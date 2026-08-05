package middleware

import (
	"bytes"
	"fmt"
	"io"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/logger"

	"github.com/gin-gonic/gin"
)

// payloadLogEntry 一条请求/响应体日志记录，序列化为 JSON Lines 写入日志文件。
type payloadLogEntry struct {
	Time                 string `json:"time"`
	RequestId            string `json:"request_id,omitempty"`
	Method               string `json:"method"`
	Path                 string `json:"path"`
	Route                string `json:"route,omitempty"`
	Status               int    `json:"status"`
	LatencyMs            int64  `json:"latency_ms"`
	UserId               int    `json:"user_id,omitempty"`
	TokenId              int    `json:"token_id,omitempty"`
	ChannelId            int    `json:"channel_id,omitempty"`
	Model                string `json:"model,omitempty"`
	Stream               bool   `json:"stream,omitempty"`
	RequestBody          string `json:"request_body,omitempty"`
	RequestBodyTruncated bool   `json:"request_body_truncated,omitempty"`
	ResponseBody         string `json:"response_body,omitempty"`
	RespBodyTruncated    bool   `json:"response_body_truncated,omitempty"`
	Error                string `json:"error,omitempty"`
}

// payloadResponseWriter 包装 gin.ResponseWriter，将响应体复制一份到有上限的
// 缓冲区（模式同 auditResponseWriter）。嵌入接口自动透传 Flush/Hijack 等方法，
// SSE 流式响应的分块会自然累积进缓冲区，超出上限则标记截断。
type payloadResponseWriter struct {
	gin.ResponseWriter
	body      bytes.Buffer
	maxBytes  int
	truncated bool
}

func (w *payloadResponseWriter) Write(b []byte) (int, error) {
	if w.body.Len() < w.maxBytes {
		if remain := w.maxBytes - w.body.Len(); remain >= len(b) {
			w.body.Write(b)
		} else {
			w.body.Write(b[:remain])
			w.truncated = true
		}
	} else {
		w.truncated = true
	}
	return w.ResponseWriter.Write(b)
}

func (w *payloadResponseWriter) WriteString(s string) (int, error) {
	return w.Write([]byte(s))
}

// PayloadLog 记录 relay 路由（含 video router）成功与失败请求的请求/响应体。
// 注意：RouteTag 由组级中间件在 c.Next() 内设置，因此 relay 判定必须在 c.Next() 之后；
// c.Next() 之前只能做配置开关与 websocket 过滤。
func PayloadLog() gin.HandlerFunc {
	return func(c *gin.Context) {
		cfg := common.GetPayloadLogConfig()
		if !cfg.Enabled || strings.EqualFold(c.GetHeader("Upgrade"), "websocket") {
			c.Next()
			return
		}
		start := time.Now()
		writer := &payloadResponseWriter{ResponseWriter: c.Writer, maxBytes: cfg.MaxBodyKB * 1024}
		c.Writer = writer
		c.Next()
		if c.GetString(RouteTagKey) != "relay" {
			return
		}
		entry := buildPayloadEntry(c, cfg, writer, start)
		line, err := common.Marshal(entry)
		if err != nil {
			return
		}
		logger.EnqueuePayloadLine(append(line, '\n'))
	}
}

func buildPayloadEntry(c *gin.Context, cfg common.PayloadLogConfig, w *payloadResponseWriter, start time.Time) payloadLogEntry {
	maxBytes := int64(cfg.MaxBodyKB) * 1024
	entry := payloadLogEntry{
		Time:      time.Now().Format(time.RFC3339Nano),
		RequestId: c.GetString(common.RequestIdKey),
		Method:    c.Request.Method,
		// 不记录 RawQuery：部分提供商（如 Gemini）在 query 中携带 key
		Path:      c.Request.URL.Path,
		Route:     c.FullPath(),
		Status:    w.Status(),
		LatencyMs: time.Since(start).Milliseconds(),
		UserId:    c.GetInt("id"),
		TokenId:   c.GetInt("token_id"),
		ChannelId: common.GetContextKeyInt(c, constant.ContextKeyChannelId),
		Model:     common.GetContextKeyString(c, constant.ContextKeyOriginalModel),
	}
	if len(c.Errors) > 0 {
		errStr := c.Errors.String()
		if len(errStr) > 1024 {
			errStr = errStr[:1024]
		}
		entry.Error = errStr
	}

	reqContentType := c.GetHeader("Content-Type")
	switch {
	case c.Request.ContentLength == 0:
		// 无请求体
	case !isTextualPayloadContentType(reqContentType):
		entry.RequestBody = binaryBodyPlaceholder(c.Request.ContentLength, reqContentType)
	default:
		// 只读取前缀并复位，绝不调用 storage.Bytes()：
		// disk-backed 存储会把整个文件 ReadFull 进堆（上限 128MB）。
		if storage, err := common.GetBodyStorage(c); err == nil {
			data, readErr := io.ReadAll(io.LimitReader(storage, maxBytes+1))
			_, _ = storage.Seek(0, io.SeekStart)
			if readErr == nil {
				if int64(len(data)) > maxBytes {
					data = data[:maxBytes]
					entry.RequestBodyTruncated = true
				}
				entry.RequestBody = string(data)
			}
		}
	}

	respContentType := w.Header().Get("Content-Type")
	entry.Stream = strings.Contains(respContentType, "text/event-stream")
	if w.body.Len() > 0 {
		if isTextualPayloadContentType(respContentType) {
			entry.ResponseBody = w.body.String()
			entry.RespBodyTruncated = w.truncated
		} else {
			entry.ResponseBody = binaryBodyPlaceholder(int64(w.body.Len()), respContentType)
		}
	} else if w.truncated {
		entry.ResponseBody = binaryBodyPlaceholder(-1, respContentType)
	}
	return entry
}

func binaryBodyPlaceholder(size int64, contentType string) string {
	if size > 0 {
		return fmt.Sprintf("[binary body omitted: %d bytes, content-type: %s]", size, contentType)
	}
	return fmt.Sprintf("[binary body omitted, content-type: %s]", contentType)
}

func isTextualPayloadContentType(contentType string) bool {
	ct := strings.ToLower(contentType)
	return strings.Contains(ct, "json") ||
		strings.HasPrefix(ct, "text/") ||
		strings.Contains(ct, "xml") ||
		strings.Contains(ct, "x-www-form-urlencoded") ||
		strings.Contains(ct, "javascript")
}
