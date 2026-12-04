package service

import (
	"context"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/relaykit/dto"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"gorm.io/gorm"
)

// Dedicated environment settings allow Feishu alongside the existing email
// preference. Never expose or include either credential in status responses.
func feishuDestination(ctx context.Context) (string, string) {
	if url := strings.TrimSpace(os.Getenv("NEXLANE_FEISHU_WEBHOOK_URL")); url != "" {
		return url, strings.TrimSpace(os.Getenv("NEXLANE_FEISHU_SIGNING_SECRET"))
	}
	var root model.User
	if model.DB.WithContext(ctx).Where("role = ?", common.RoleRootUser).First(&root).Error != nil {
		return "", ""
	}
	settings := root.GetSetting()
	if settings.NotifyType == dto.NotifyTypeWebhook && isFeishuWebhookURL(settings.WebhookUrl) {
		return settings.WebhookUrl, settings.WebhookSecret
	}
	return "", ""
}

// RootUsesFeishuNotifications prevents the legacy commerce poll from duplicating
// the durable Feishu incident notifications. Dedicated email alerts stay enabled.
func RootUsesFeishuNotifications(ctx context.Context) bool {
	var root model.User
	if model.DB.WithContext(ctx).Where("role = ?", common.RoleRootUser).First(&root).Error != nil {
		return false
	}
	settings := root.GetSetting()
	return settings.NotifyType == dto.NotifyTypeWebhook && isFeishuWebhookURL(settings.WebhookUrl)
}

func FeishuOperationsConfigured() bool {
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	url, _ := feishuDestination(ctx)
	return url != ""
}

func CollectFeishuOperations(ctx context.Context, now int64) error {
	if err := model.ReconcileFeishuTopUps(ctx, now); err != nil {
		return err
	}
	settings := operation_setting.GetMonitorSetting()
	snapshot, err := model.GetCommerceMonitorSnapshot(ctx, now, 86400, int64(settings.CommercePendingOrderMinutes*60), int64(settings.CommerceBalanceStaleMinutes*60), settings.CommerceLowBalanceThreshold)
	if err != nil {
		return err
	}
	signals := []struct {
		key         string
		active      bool
		severity    int
		title, body string
	}{
		{"pending_orders", snapshot.Orders.StalePending > 0, 1, "Nexlane overdue top-up orders", fmt.Sprintf("%d orders exceed the pending threshold. Abandoned checkout is possible; investigate before treating this as a payment failure.", snapshot.Orders.StalePending)},
		{"order_state", snapshot.Orders.InconsistentStateCount > 0, 2, "Nexlane inconsistent payment records", fmt.Sprintf("%d order statuses disagree with their completion timestamps. Reconcile payment and credit records.", snapshot.Orders.InconsistentStateCount)},
		{"upstream_balance", len(snapshot.Balances.LowChannels) > 0, 2, "Nexlane upstream balance low", fmt.Sprintf("%d enabled channels have recorded balances below the configured threshold. Provider units vary; verify upstream billing.", len(snapshot.Balances.LowChannels))},
		{"balance_stale", len(snapshot.Balances.StaleChannels) > 0, 1, "Nexlane upstream balance data stale", fmt.Sprintf("%d channels have outdated recorded balances. This is a freshness warning, not proof that funds are exhausted.", len(snapshot.Balances.StaleChannels))},
	}
	var configured int64
	if err := model.DB.WithContext(ctx).Model(&model.Channel{}).Count(&configured).Error; err != nil {
		return err
	}
	signals = append(signals, struct {
		key         string
		active      bool
		severity    int
		title, body string
	}{"no_channels", configured > 0 && snapshot.Balances.EnabledChannels == 0, 2, "Nexlane has no enabled channels", "All configured channels are disabled. Check routing and channel status."})
	var consumed, failed, failedTasks int64
	logs := model.LOG_DB.WithContext(ctx).Model(&model.Log{}).Where("created_at >= ? AND created_at <= ?", now-900, now).Session(&gorm.Session{})
	if err := logs.Where("type = ?", model.LogTypeConsume).Count(&consumed).Error; err != nil {
		return err
	}
	if err := logs.Where("type = ?", model.LogTypeError).Count(&failed).Error; err != nil {
		return err
	}
	// Low traffic or disabled logging cannot establish recovery.
	if common.LogConsumeEnabled && consumed+failed >= 20 {
		signals = append(signals, struct {
			key         string
			active      bool
			severity    int
			title, body string
		}{"api_errors", failed*5 >= consumed+failed, 2, "Nexlane recorded API error rate elevated", fmt.Sprintf("Last 15 minutes: %d consumption records and %d error records. Threshold: at least 20 records and 20%% errors. Logs can include client errors or retries; investigate before identifying an upstream outage.", consumed, failed)})
	}

	signals = append(signals, struct {
		key         string
		active      bool
		severity    int
		title, body string
	}{"usage_visibility", !common.LogConsumeEnabled, 1, "Nexlane API error-rate monitoring incomplete", "Consumption logging is disabled. A reliable denominator is unavailable; the API error-rate alarm is suspended."})
	if err := model.DB.WithContext(ctx).Model(&model.SystemTask{}).Where("status = ? AND updated_at >= ? AND type <> ?", model.SystemTaskStatusFailed, now-1800, "feishu_operations").Count(&failedTasks).Error; err != nil {
		return err
	}
	signals = append(signals, struct {
		key         string
		active      bool
		severity    int
		title, body string
	}{"task_failures", failedTasks > 0, 1, "Nexlane background task failures", fmt.Sprintf("%d failed task runs in the past 30 minutes. Review System Info > Tasks; the count does not imply these tasks are still failing.", failedTasks)})
	for _, s := range signals {
		if err := model.QueueFeishuSignal(ctx, s.key, s.active, s.severity, s.title, s.body, now); err != nil {
			return err
		}
	}
	// One rolling 24h digest per UTC date. No customer-level data is included.
	daily := fmt.Sprintf("Orders created in the last 24h: %d; currently successful: %d; pending: %d; failed: %d.\nEnabled channels: %d; untracked balances: %d.\nLast 15m API log records: %d consumption / %d errors. Usage logging enabled: %t.\nThis digest confirms this process ran; it cannot detect total site downtime.", snapshot.Orders.Total, snapshot.Orders.Success, snapshot.Orders.Pending, snapshot.Orders.Failed, snapshot.Balances.EnabledChannels, snapshot.Balances.UntrackedChannels, consumed, failed, common.LogConsumeEnabled)
	return model.InsertFeishuNotification(model.DB.WithContext(ctx), model.FeishuNotification{EventKey: fmt.Sprintf("digest:%d", now/86400), Kind: "daily_digest", Title: "Nexlane daily operations digest (UTC)", Body: daily, CreatedAt: now})
}

// The global task lease serializes dispatch across instances. Requests are paced
// below the bot burst limit. A process crash after acceptance can still duplicate
// delivery; the stable event reference helps operators identify such duplicates.
func DispatchFeishuNotifications(ctx context.Context, now int64, send func(context.Context, model.FeishuNotification) error) (int, error) {
	rows, err := model.NextFeishuNotifications(ctx, now)
	if err != nil {
		return 0, err
	}
	sent := 0
	for i, n := range rows {
		if err := ctx.Err(); err != nil {
			return sent, err
		}
		if i > 0 {
			timer := time.NewTimer(250 * time.Millisecond)
			select {
			case <-ctx.Done():
				timer.Stop()
				return sent, ctx.Err()
			case <-timer.C:
			}
		}
		deliveryErr := send(ctx, n)
		if err := model.FinishFeishuNotification(ctx, n, common.GetTimestamp(), deliveryErr == nil); err != nil {
			return sent, err
		}
		if deliveryErr != nil {
			return sent, fmt.Errorf("Feishu rejected or could not receive a notification; queued for retry")
		}
		sent++
	}
	return sent, nil
}
func SendQueuedFeishuNotification(ctx context.Context, n model.FeishuNotification) error {
	url, secret := feishuDestination(ctx)
	body := n.Body + "\nObserved at: " + time.Unix(n.CreatedAt, 0).UTC().Format(time.RFC3339) + "\nEvent reference: " + n.EventKey
	return sendOperationalFeishu(ctx, url, secret, dto.NewNotify(n.Kind, n.Title, body, nil), n.Severity)
}

func NotifyFeishuDeliveryFailure(ctx context.Context, now int64) {
	state, err := model.GetOperationalAlertState(ctx, "feishu_email_fallback")
	if err != nil || now-state.SentAt < 3600 {
		return
	}
	var root model.User
	if model.DB.WithContext(ctx).Where("role = ?", common.RoleRootUser).First(&root).Error != nil {
		return
	}
	settings := root.GetSetting()
	email := settings.NotificationEmail
	if email == "" {
		email = root.Email
	}
	if email == "" {
		return
	}
	// Force the independently configured email destination, never recursively send
	// a "Feishu is down" message through the same failing bot.
	settings.NotifyType = dto.NotifyTypeEmail
	err = NotifyUser(root.Id, email, settings, dto.NewNotify("feishu_delivery_failure", "[Nexlane] Feishu notification delivery failed", "Operational notifications remain queued. Check the bot destination, signing secret and network. No customer data is included.", nil))
	if err == nil {
		_ = model.SaveOperationalAlertState(ctx, model.OperationalAlertState{Name: state.Name, Signal: 1, SentAt: now})
	}
}
