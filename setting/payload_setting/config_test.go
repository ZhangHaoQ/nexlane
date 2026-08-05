package payload_setting

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/config"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestUpdateAndSync(t *testing.T) {
	old := payloadLogSetting
	t.Cleanup(func() {
		payloadLogSetting = old
		syncToCommon()
	})

	cfg := config.GlobalConfig.Get("payload_log_setting")
	require.NotNil(t, cfg, "payload_log_setting 应已通过 init 注册")

	err := config.UpdateConfigFromMap(cfg, map[string]string{
		"enabled":          "true",
		"dir":              "/tmp/payload",
		"max_body_kb":      "512",
		"max_file_size_mb": "50",
		"max_backups":      "3",
		"max_age_days":     "2",
		"compress":         "true",
		"queue_size":       "128",
	})
	require.NoError(t, err)
	UpdateAndSync()

	assert.Equal(t, common.PayloadLogConfig{
		Enabled:       true,
		Dir:           "/tmp/payload",
		MaxBodyKB:     512,
		MaxFileSizeMB: 50,
		MaxBackups:    3,
		MaxAgeDays:    2,
		Compress:      true,
		QueueSize:     128,
	}, common.GetPayloadLogConfig())
}

func TestSyncToCommonNormalizesInvalidValues(t *testing.T) {
	old := payloadLogSetting
	t.Cleanup(func() {
		payloadLogSetting = old
		syncToCommon()
	})

	payloadLogSetting = PayloadLogSetting{
		Enabled:       true,
		MaxBodyKB:     0,
		MaxFileSizeMB: -1,
		MaxBackups:    -2,
		MaxAgeDays:    -3,
		QueueSize:     0,
	}
	syncToCommon()

	got := common.GetPayloadLogConfig()
	assert.True(t, got.Enabled)
	assert.Equal(t, 256, got.MaxBodyKB)
	assert.Equal(t, 100, got.MaxFileSizeMB)
	assert.Equal(t, 0, got.MaxBackups)
	assert.Equal(t, 0, got.MaxAgeDays)
	assert.Equal(t, 4096, got.QueueSize)
}

func TestUpdateConfigFromMapKeepsValueOnParseFailure(t *testing.T) {
	s := &PayloadLogSetting{MaxBodyKB: 256, Enabled: false}
	err := config.UpdateConfigFromMap(s, map[string]string{
		"max_body_kb": "not-a-number",
		"enabled":     "not-a-bool",
	})
	require.NoError(t, err)
	// 解析失败的字段保持原值，不会被脏数据覆盖
	assert.Equal(t, 256, s.MaxBodyKB)
	assert.False(t, s.Enabled)
}
