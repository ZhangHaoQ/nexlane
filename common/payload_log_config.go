package common

import (
	"sync"
)

// PayloadLogConfig 请求/响应体日志配置（由 payload_setting 包更新）
// 所有字段均为标量，可直接用 == 比较配置是否变化。
type PayloadLogConfig struct {
	// Enabled 是否启用请求/响应体日志
	Enabled bool
	// Dir 日志目录，空表示使用 *LogDir
	Dir string
	// MaxBodyKB 请求/响应各自捕获上限（KB），超出部分截断
	MaxBodyKB int
	// MaxFileSizeMB 单个日志文件切割大小（MB）
	MaxFileSizeMB int
	// MaxBackups 保留的旧日志文件数量（0 = 保留全部）
	MaxBackups int
	// MaxAgeDays 旧日志文件保留天数（0 = 不按天数删除）
	MaxAgeDays int
	// Compress 切割后的旧文件是否 gzip 压缩
	Compress bool
	// QueueSize 异步写入队列长度
	QueueSize int
}

// 全局请求/响应体日志配置
var payloadLogConfig = PayloadLogConfig{
	Enabled:       false,
	Dir:           "",
	MaxBodyKB:     256,
	MaxFileSizeMB: 100,
	MaxBackups:    10,
	MaxAgeDays:    7,
	Compress:      false,
	QueueSize:     4096,
}
var payloadLogConfigMu sync.RWMutex

// GetPayloadLogConfig 获取请求/响应体日志配置
func GetPayloadLogConfig() PayloadLogConfig {
	payloadLogConfigMu.RLock()
	defer payloadLogConfigMu.RUnlock()
	return payloadLogConfig
}

// SetPayloadLogConfig 设置请求/响应体日志配置
func SetPayloadLogConfig(config PayloadLogConfig) {
	payloadLogConfigMu.Lock()
	defer payloadLogConfigMu.Unlock()
	payloadLogConfig = config
}
