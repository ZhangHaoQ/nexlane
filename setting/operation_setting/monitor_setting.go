package operation_setting

import (
	"os"
	"strconv"

	"github.com/QuantumNous/new-api/setting/config"
)

type MonitorSetting struct {
	AutoTestChannelEnabled      bool    `json:"auto_test_channel_enabled"`
	AutoTestChannelMinutes      float64 `json:"auto_test_channel_minutes"`
	ChannelTestMode             string  `json:"channel_test_mode"`
	CommerceMonitorEnabled      bool    `json:"commerce_monitor_enabled"`
	CommerceMonitorMinutes      float64 `json:"commerce_monitor_minutes"`
	CommercePendingOrderMinutes float64 `json:"commerce_pending_order_minutes"`
	CommerceLowBalanceThreshold float64 `json:"commerce_low_balance_threshold"`
	CommerceBalanceStaleMinutes float64 `json:"commerce_balance_stale_minutes"`
	CommerceMonitorNotify       bool    `json:"commerce_monitor_notify"`
}

const (
	ChannelTestModeScheduledAll    = "scheduled_all"
	ChannelTestModePassiveRecovery = "passive_recovery"
)

// 默认配置
var monitorSetting = MonitorSetting{
	AutoTestChannelEnabled:      false,
	AutoTestChannelMinutes:      10,
	ChannelTestMode:             ChannelTestModeScheduledAll,
	CommerceMonitorEnabled:      true,
	CommerceMonitorMinutes:      10,
	CommercePendingOrderMinutes: 30,
	CommerceLowBalanceThreshold: 10,
	CommerceBalanceStaleMinutes: 24 * 60,
	CommerceMonitorNotify:       true,
}

func init() {
	// 注册到全局配置管理器
	config.GlobalConfig.Register("monitor_setting", &monitorSetting)
}

func GetMonitorSetting() *MonitorSetting {
	if os.Getenv("CHANNEL_TEST_FREQUENCY") != "" {
		frequency, err := strconv.Atoi(os.Getenv("CHANNEL_TEST_FREQUENCY"))
		if err == nil && frequency > 0 {
			monitorSetting.AutoTestChannelEnabled = true
			monitorSetting.AutoTestChannelMinutes = float64(frequency)
			monitorSetting.ChannelTestMode = ChannelTestModeScheduledAll
		}
	}
	if enabled, ok := os.LookupEnv("CHANNEL_TEST_ENABLED"); ok {
		parsed, err := strconv.ParseBool(enabled)
		if err == nil {
			monitorSetting.AutoTestChannelEnabled = parsed
		}
	}
	if monitorSetting.ChannelTestMode != ChannelTestModePassiveRecovery {
		monitorSetting.ChannelTestMode = ChannelTestModeScheduledAll
	}
	return &monitorSetting
}
