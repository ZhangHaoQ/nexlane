package middleware

import (
	"bytes"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/logger"

	"io"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

const payloadTestLogFile = "relay-payload.log"

// payloadLogFixture 复刻生产环境的中间件顺序（PayloadLog 在组级 RouteTag 之前），
// 每个用例使用独立临时目录，避免用例间日志文件互相污染。
type payloadLogFixture struct {
	engine *gin.Engine
	dir    string
	// handler 读到的请求体长度，用于确认中间件不影响下游正常读取请求体
	handlerBodyLen int
}

func setupPayloadLogFixture(t *testing.T, mutateCfg func(cfg *common.PayloadLogConfig)) *payloadLogFixture {
	t.Helper()
	f := &payloadLogFixture{dir: t.TempDir()}

	cfg := common.GetPayloadLogConfig()
	cfg.Enabled = true
	cfg.Dir = f.dir
	cfg.MaxBodyKB = 256
	cfg.QueueSize = 64
	if mutateCfg != nil {
		mutateCfg(&cfg)
	}
	common.SetPayloadLogConfig(cfg)
	logger.StartPayloadLogger()
	logger.NotifyPayloadConfigChanged()

	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(RequestId())
	engine.Use(PayloadLog())

	relay := engine.Group("/v1")
	relay.Use(RouteTag("relay"))
	relay.Use(func(c *gin.Context) {
		c.Set("id", 7)
		c.Set("token_id", 8)
		common.SetContextKey(c, constant.ContextKeyChannelId, 9)
		common.SetContextKey(c, constant.ContextKeyOriginalModel, "gpt-4o")
		c.Next()
	})
	relay.POST("/chat/completions", func(c *gin.Context) {
		storage, err := common.GetBodyStorage(c)
		if err == nil {
			data, _ := io.ReadAll(storage)
			f.handlerBodyLen = len(data)
		}
		c.JSON(http.StatusOK, gin.H{"id": "chatcmpl-1", "choices": []any{}})
	})
	relay.POST("/stream", func(c *gin.Context) {
		c.Header("Content-Type", "text/event-stream")
		c.Writer.WriteHeader(http.StatusOK)
		for _, chunk := range []string{"data: one\n\n", "data: two\n\n", "data: three\n\n"} {
			_, _ = c.Writer.WriteString(chunk)
			c.Writer.Flush()
		}
	})
	relay.POST("/fail", func(c *gin.Context) {
		_ = c.Error(errors.New("upstream boom"))
		c.JSON(http.StatusInternalServerError, gin.H{"error": "upstream boom"})
	})
	relay.POST("/big-response", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"id": "big-resp", "padding": strings.Repeat("b", 3000)})
	})
	relay.GET("/realtime", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})

	api := engine.Group("/api")
	api.Use(RouteTag("api"))
	api.POST("/data", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"ok": true})
	})

	f.engine = engine
	return f
}

func (f *payloadLogFixture) doRequest(method, path, contentType string, body []byte, headers map[string]string) {
	req := httptest.NewRequest(method, path, bytes.NewReader(body))
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	w := httptest.NewRecorder()
	f.engine.ServeHTTP(w, req)
}

func (f *payloadLogFixture) logPath() string {
	return filepath.Join(f.dir, payloadTestLogFile)
}

func readPayloadEntries(t *testing.T, dir string) []payloadLogEntry {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(dir, payloadTestLogFile))
	require.NoError(t, err)
	var entries []payloadLogEntry
	for _, line := range strings.Split(strings.TrimSpace(string(data)), "\n") {
		if line == "" {
			continue
		}
		var e payloadLogEntry
		require.NoError(t, common.UnmarshalJsonStr(line, &e))
		entries = append(entries, e)
	}
	return entries
}

// waitReady 反复发送探测请求直到有一条落盘。
// 配置重建与队列消费都是异步的，这里以「探测请求出现在日志文件」作为
// worker 已接管当前目录的同步点（非时序断言）。
func (f *payloadLogFixture) waitReady(t *testing.T) {
	t.Helper()
	require.Eventually(t, func() bool {
		f.doRequest(http.MethodPost, "/v1/chat/completions", "application/json",
			[]byte(`{"model":"probe","messages":[{"role":"user","content":"warmup"}]}`), nil)
		data, err := os.ReadFile(f.logPath())
		return err == nil && bytes.Contains(data, []byte("warmup"))
	}, 3*time.Second, 5*time.Millisecond)
}

// waitLogged 等待包含 substr 的日志行出现并返回解析后的条目（异步落盘的同步点）。
func (f *payloadLogFixture) waitLogged(t *testing.T, substr string) payloadLogEntry {
	t.Helper()
	var found payloadLogEntry
	require.Eventually(t, func() bool {
		data, err := os.ReadFile(f.logPath())
		if err != nil || !bytes.Contains(data, []byte(substr)) {
			return false
		}
		for _, e := range readPayloadEntries(t, f.dir) {
			if strings.Contains(e.RequestBody, substr) || strings.Contains(e.ResponseBody, substr) {
				found = e
				return true
			}
		}
		return false
	}, 3*time.Second, 5*time.Millisecond)
	return found
}

func TestPayloadLog_Disabled(t *testing.T) {
	f := setupPayloadLogFixture(t, func(cfg *common.PayloadLogConfig) {
		cfg.Enabled = false
	})
	f.doRequest(http.MethodPost, "/v1/chat/completions", "application/json",
		[]byte(`{"model":"gpt-4o","messages":[]}`), nil)
	// 开关检查在中间件内同步完成，未启用时不会捕获更不会入队，日志文件不应创建
	_, err := os.Stat(f.logPath())
	assert.True(t, os.IsNotExist(err), "disabled 时不应创建日志文件")
}

func TestPayloadLog_HappyPath(t *testing.T) {
	f := setupPayloadLogFixture(t, nil)
	f.waitReady(t)

	body := []byte(`{"model":"gpt-4o","messages":[{"role":"user","content":"hello-happy"}]}`)
	f.doRequest(http.MethodPost, "/v1/chat/completions", "application/json", body, nil)

	entry := f.waitLogged(t, "hello-happy")
	assert.Equal(t, http.StatusOK, entry.Status)
	assert.Equal(t, http.MethodPost, entry.Method)
	assert.Equal(t, "/v1/chat/completions", entry.Path)
	assert.Equal(t, "/v1/chat/completions", entry.Route)
	assert.Equal(t, 7, entry.UserId)
	assert.Equal(t, 8, entry.TokenId)
	assert.Equal(t, 9, entry.ChannelId)
	assert.Equal(t, "gpt-4o", entry.Model)
	assert.NotEmpty(t, entry.RequestId)
	assert.Equal(t, string(body), entry.RequestBody)
	assert.False(t, entry.RequestBodyTruncated)
	assert.Contains(t, entry.ResponseBody, "chatcmpl-1")
	assert.False(t, entry.RespBodyTruncated)
	assert.Empty(t, entry.Error)
	// 中间件只包装 writer，不影响下游 handler 读取完整请求体
	assert.Equal(t, len(body), f.handlerBodyLen)
	// 写入文件的条目同时进入内存 hub，供管理界面查看
	foundInHub := false
	for _, line := range logger.PayloadLogSnapshot() {
		if bytes.Contains(line, []byte("hello-happy")) {
			foundInHub = true
			break
		}
	}
	assert.True(t, foundInHub)
}

func TestPayloadLog_Truncation(t *testing.T) {
	f := setupPayloadLogFixture(t, func(cfg *common.PayloadLogConfig) {
		cfg.MaxBodyKB = 1
	})
	f.waitReady(t)

	longContent := strings.Repeat("a", 3000)
	body := []byte(fmt.Sprintf(`{"model":"gpt-4o","messages":[{"role":"user","content":"%s"}]}`, longContent))
	f.doRequest(http.MethodPost, "/v1/big-response", "application/json", body, nil)

	entry := f.waitLogged(t, "aaaa")
	assert.True(t, entry.RequestBodyTruncated)
	assert.Len(t, entry.RequestBody, 1024)
	assert.True(t, entry.RespBodyTruncated)
	assert.Len(t, entry.ResponseBody, 1024)
}

func TestPayloadLog_BinaryRequestBody(t *testing.T) {
	f := setupPayloadLogFixture(t, nil)
	f.waitReady(t)

	binaryBody := bytes.Repeat([]byte{0x00, 0xFF, 0x10}, 32) // 96 bytes
	f.doRequest(http.MethodPost, "/v1/chat/completions", "application/octet-stream", binaryBody, nil)

	// 二进制请求体不记原文，只记占位符；占位符本身即为该条目的唯一标记
	entry := f.waitLogged(t, "binary body omitted")
	assert.Contains(t, entry.RequestBody, "binary body omitted")
	assert.Contains(t, entry.RequestBody, "96 bytes")
	assert.NotContains(t, entry.RequestBody, "\x00\xff")
	assert.Contains(t, entry.ResponseBody, "chatcmpl-1")
}

func TestPayloadLog_StreamResponse(t *testing.T) {
	f := setupPayloadLogFixture(t, nil)
	f.waitReady(t)

	f.doRequest(http.MethodPost, "/v1/stream", "application/json",
		[]byte(`{"model":"gpt-4o","stream":true,"messages":[{"role":"user","content":"sse-case"}]}`), nil)

	entry := f.waitLogged(t, "sse-case")
	assert.True(t, entry.Stream)
	assert.Contains(t, entry.ResponseBody, "data: one")
	assert.Contains(t, entry.ResponseBody, "data: two")
	assert.Contains(t, entry.ResponseBody, "data: three")
	assert.False(t, entry.RespBodyTruncated)
}

func TestPayloadLog_FailedRequestRecorded(t *testing.T) {
	f := setupPayloadLogFixture(t, nil)
	f.waitReady(t)

	f.doRequest(http.MethodPost, "/v1/fail", "application/json",
		[]byte(`{"model":"gpt-4o","messages":[{"role":"user","content":"fail-case"}]}`), nil)

	entry := f.waitLogged(t, "fail-case")
	assert.Equal(t, http.StatusInternalServerError, entry.Status)
	assert.Contains(t, entry.ResponseBody, "upstream boom")
	assert.Contains(t, entry.Error, "upstream boom")
}

// TestPayloadLog_NonRelayRouteSkipped 非 relay 路由不记录。
// 负向断言利用队列 FIFO 特性：先发被测请求，再发一条带标记的 relay 请求作为屏障，
// 待屏障落盘后，此前入队的条目必然已全部写入。
func TestPayloadLog_NonRelayRouteSkipped(t *testing.T) {
	f := setupPayloadLogFixture(t, nil)
	f.waitReady(t)

	f.doRequest(http.MethodPost, "/api/data", "application/json", []byte(`{"x":1}`), nil)
	f.doRequest(http.MethodPost, "/v1/chat/completions", "application/json",
		[]byte(`{"model":"probe","messages":[{"role":"user","content":"barrier-api"}]}`), nil)
	f.waitLogged(t, "barrier-api")

	for _, e := range readPayloadEntries(t, f.dir) {
		assert.NotEqual(t, "/api/data", e.Path, "非 relay 路由不应被记录")
	}
}

func TestPayloadLog_WebsocketSkipped(t *testing.T) {
	f := setupPayloadLogFixture(t, nil)
	f.waitReady(t)

	f.doRequest(http.MethodGet, "/v1/realtime", "", nil, map[string]string{
		"Connection": "Upgrade",
		"Upgrade":    "websocket",
	})
	f.doRequest(http.MethodPost, "/v1/chat/completions", "application/json",
		[]byte(`{"model":"probe","messages":[{"role":"user","content":"barrier-ws"}]}`), nil)
	f.waitLogged(t, "barrier-ws")

	for _, e := range readPayloadEntries(t, f.dir) {
		assert.NotEqual(t, "/v1/realtime", e.Path, "websocket 请求不应被记录")
	}
}
