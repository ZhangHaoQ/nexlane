package payload_setting

import (
	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/logger"
	"github.com/QuantumNous/new-api/setting/config"
)

// PayloadLogSetting 请求/响应体日志配置
type PayloadLogSetting struct {
	// Enabled 是否启用请求/响应体日志
	Enabled bool `json:"enabled"`
	// Dir 日志目录，空表示使用 --log-dir 指定的目录
	Dir string `json:"dir"`
	// MaxBodyKB 请求/响应各自捕获上限（KB）
	MaxBodyKB int `json:"max_body_kb"`
	// MaxFileSizeMB 单个日志文件切割大小（MB）
	MaxFileSizeMB int `json:"max_file_size_mb"`
	// MaxBackups 保留的旧日志文件数量（0 = 保留全部）
	MaxBackups int `json:"max_backups"`
	// MaxAgeDays 旧日志文件保留天数（0 = 不按天数删除）
	MaxAgeDays int `json:"max_age_days"`
	// Compress 切割后的旧文件是否 gzip 压缩
	Compress bool `json:"compress"`
	// QueueSize 异步写入队列长度
	QueueSize int `json:"queue_size"`
}

// 默认配置
var payloadLogSetting = PayloadLogSetting{
	Enabled:       false,
	Dir:           "",
	MaxBodyKB:     256,
	MaxFileSizeMB: 100,
	MaxBackups:    10,
	MaxAgeDays:    7,
	Compress:      false,
	QueueSize:     4096,
}

func init() {
	// 注册到全局配置管理器
	config.GlobalConfig.Register("payload_log_setting", &payloadLogSetting)
	// 同步初始配置到 common 包
	syncToCommon()
}

// syncToCommon 将配置同步到 common 包
func syncToCommon() {
	s := payloadLogSetting
	// 归一化非法值：DB 中的脏数据不应打垮日志路径
	if s.MaxBodyKB <= 0 {
		s.MaxBodyKB = 256
	}
	if s.MaxFileSizeMB <= 0 {
		s.MaxFileSizeMB = 100
	}
	if s.MaxBackups < 0 {
		s.MaxBackups = 0
	}
	if s.MaxAgeDays < 0 {
		s.MaxAgeDays = 0
	}
	if s.QueueSize <= 0 {
		s.QueueSize = 4096
	}
	common.SetPayloadLogConfig(common.PayloadLogConfig{
		Enabled:       s.Enabled,
		Dir:           s.Dir,
		MaxBodyKB:     s.MaxBodyKB,
		MaxFileSizeMB: s.MaxFileSizeMB,
		MaxBackups:    s.MaxBackups,
		MaxAgeDays:    s.MaxAgeDays,
		Compress:      s.Compress,
		QueueSize:     s.QueueSize,
	})
}

// GetPayloadLogSetting 获取请求/响应体日志设置
func GetPayloadLogSetting() *PayloadLogSetting {
	return &payloadLogSetting
}

// UpdateAndSync 更新配置并同步到 common 包
// 当配置从数据库加载后，需要调用此函数同步。
// 注意：调用方（model.updateOptionMap）持有 common.OptionMapRWMutex 写锁，
// 此函数必须保持轻量：只做互斥量赋值 + 非阻塞信号，禁止 I/O、禁止访问 OptionMap。
func UpdateAndSync() {
	syncToCommon()
	logger.NotifyPayloadConfigChanged()
}
