package controller

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/QuantumNous/new-api/logger"

	"github.com/gin-gonic/gin"
)

// GetPayloadLogsRecent 返回内存中保留的最近请求/响应体日志（最新在前）。
// 仅保留自进程启动以来的条目，完整历史请查看日志文件。
func GetPayloadLogsRecent(c *gin.Context) {
	lines := logger.PayloadLogSnapshot()
	entries := make([]json.RawMessage, 0, len(lines))
	for i := len(lines) - 1; i >= 0; i-- {
		entries = append(entries, json.RawMessage(bytes.TrimSpace(lines[i])))
	}
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "",
		"data":    entries,
	})
}

// StreamPayloadLogs 以 SSE 实时推送请求/响应体日志，直到客户端断开连接。
func StreamPayloadLogs(c *gin.Context) {
	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")
	c.Writer.WriteHeader(http.StatusOK)
	c.Writer.Flush()

	ch := logger.SubscribePayloadLogs()
	defer logger.UnsubscribePayloadLogs(ch)

	ctx := c.Request.Context()
	heartbeat := time.NewTicker(25 * time.Second)
	defer heartbeat.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-heartbeat.C:
			// 注释行心跳，防止反向代理断开空闲连接
			_, _ = fmt.Fprint(c.Writer, ": ping\n\n")
			c.Writer.Flush()
		case line := <-ch:
			_, _ = fmt.Fprintf(c.Writer, "data: %s\n\n", bytes.TrimSpace(line))
			c.Writer.Flush()
		}
	}
}
