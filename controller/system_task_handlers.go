package controller

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/relaykit/dto"
	"github.com/QuantumNous/new-api/service"
	"github.com/QuantumNous/new-api/setting/operation_setting"
)

// RegisterScheduledSystemTasks wires periodic channel, upstream model,
// commerce, and async task checks into the system task framework so a DB lease
// dedups execution across multiple master instances and each run is recorded as
// one task row. Call this before service.StartSystemTaskRunner.
func RegisterScheduledSystemTasks() {
	service.RegisterSystemTaskHandler(channelTestHandler{})
	service.RegisterSystemTaskHandler(modelUpdateHandler{})
	service.RegisterSystemTaskHandler(commerceMonitorHandler{})
	service.RegisterSystemTaskHandler(growthCleanupHandler{})
	service.RegisterSystemTaskHandler(feishuOperationsHandler{})
	service.RegisterSystemTaskHandler(midjourneyPollHandler{})
	service.RegisterSystemTaskHandler(asyncTaskPollHandler{})
}

// channelTestHandler runs the scheduled "test all channels" job. Enablement and
// cadence still come from the monitor settings; only the execution path moved
// into the system task runner.
type channelTestHandler struct{}

func (channelTestHandler) Type() string { return model.SystemTaskTypeChannelTest }

func (channelTestHandler) Enabled() bool {
	return operation_setting.GetMonitorSetting().AutoTestChannelEnabled
}

func (channelTestHandler) Interval() time.Duration {
	minutes := operation_setting.GetMonitorSetting().AutoTestChannelMinutes
	if minutes <= 0 {
		minutes = 10
	}
	return time.Duration(minutes * float64(time.Minute))
}

func (channelTestHandler) NewPayload() any { return nil }

// channelTestTaskPayload controls one channel_test run. A nil/empty payload is a
// scheduled run, which uses the configured monitor ChannelTestMode and does not
// notify. A manual "test all channels" trigger sets Mode=scheduled_all and
// Notify=true to reproduce the legacy manual behavior (test every channel and
// notify root on completion).
type channelTestTaskPayload struct {
	Mode   string `json:"mode,omitempty"`
	Notify bool   `json:"notify,omitempty"`
}

func (channelTestHandler) Run(ctx context.Context, task *model.SystemTask, runnerID string) {
	payload := channelTestTaskPayload{}
	if err := task.DecodePayload(&payload); err != nil {
		finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, nil, err)
		return
	}
	summary, err := runChannelTestTask(ctx, payload.Mode, payload.Notify, service.NewSystemTaskProgressReporter(task, runnerID))
	if err != nil {
		finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, nil, err)
		return
	}
	finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusSucceeded, summary, nil)
}

type commerceMonitorHandler struct{}

func (commerceMonitorHandler) Type() string { return model.SystemTaskTypeCommerceMonitor }

func (commerceMonitorHandler) Enabled() bool {
	return operation_setting.GetMonitorSetting().CommerceMonitorEnabled
}

func (commerceMonitorHandler) Interval() time.Duration {
	minutes := operation_setting.GetMonitorSetting().CommerceMonitorMinutes
	if minutes <= 0 {
		minutes = 10
	}
	return time.Duration(minutes * float64(time.Minute))
}

func (commerceMonitorHandler) NewPayload() any { return nil }

type commerceMonitorTaskPayload struct {
	Notify *bool `json:"notify,omitempty"`
}

func (commerceMonitorHandler) Run(ctx context.Context, task *model.SystemTask, runnerID string) {
	payload := commerceMonitorTaskPayload{}
	if err := task.DecodePayload(&payload); err != nil {
		finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, nil, err)
		return
	}

	settings := operation_setting.GetMonitorSetting()
	pendingMinutes := settings.CommercePendingOrderMinutes
	if pendingMinutes <= 0 {
		pendingMinutes = 30
	}
	balanceStaleMinutes := settings.CommerceBalanceStaleMinutes
	if balanceStaleMinutes <= 0 {
		balanceStaleMinutes = 24 * 60
	}
	lowBalanceThreshold := settings.CommerceLowBalanceThreshold
	if lowBalanceThreshold < 0 {
		lowBalanceThreshold = 0
	}

	snapshot, err := model.GetCommerceMonitorSnapshot(
		ctx,
		common.GetTimestamp(),
		24*60*60,
		int64(pendingMinutes*60),
		int64(balanceStaleMinutes*60),
		lowBalanceThreshold,
	)
	if err != nil {
		finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, nil, err)
		return
	}

	notify := settings.CommerceMonitorNotify
	if payload.Notify != nil {
		notify = *payload.Notify
	}
	if notify && !service.RootUsesFeishuNotifications(ctx) && (ctx == nil || ctx.Err() == nil) {
		signal := 0
		if snapshot.Orders.StalePending > 0 {
			signal |= 1
		}
		if snapshot.Orders.InconsistentStateCount > 0 {
			signal |= 2
		}
		if len(snapshot.Balances.LowChannels) > 0 {
			signal |= 4
		}
		if len(snapshot.Balances.StaleChannels) > 0 {
			signal |= 8
		}
		previous, stateErr := model.GetOperationalAlertState(ctx, "commerce")
		if stateErr != nil {
			finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, snapshot, stateErr)
			return
		}
		if model.ShouldDeliverOperationalAlert(previous, signal, snapshot.CheckedAt) {
			subject := "[Nexlane] Order and balance alert"
			content := buildCommerceMonitorNotificationContent(snapshot)
			if signal == 0 {
				subject = "[Nexlane] Order and balance checks recovered"
				content = "The previously reported order and stored-balance checks are now clear."
			}
			if err := service.DeliverRootNotification(dto.NotifyTypeCommerceMonitor, subject, content); err != nil {
				finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, snapshot, fmt.Errorf("operational notification delivery failed; check notification and SMTP settings"))
				return
			}
			if err := model.SaveOperationalAlertState(ctx, model.OperationalAlertState{Name: "commerce", Signal: signal, SentAt: snapshot.CheckedAt}); err != nil {
				finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, snapshot, err)
				return
			}
		}
	}
	finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusSucceeded, snapshot, nil)
}

func buildCommerceMonitorNotificationContent(snapshot model.CommerceMonitorSnapshot) string {
	lines := []string{
		fmt.Sprintf("Commerce monitoring found %d issues requiring attention.", snapshot.AlertCount),
		fmt.Sprintf(
			"Top-up orders in the past 24 hours: %d total, %d successful, %d pending, %d failed, %d expired; recorded top-up amount $%.2f.",
			snapshot.Orders.Total,
			snapshot.Orders.Success,
			snapshot.Orders.Pending,
			snapshot.Orders.Failed,
			snapshot.Orders.Expired,
			snapshot.Orders.SuccessMoney,
		),
		fmt.Sprintf(
			"Order issues: %d overdue pending orders, %d inconsistent statuses.",
			snapshot.Orders.StalePending,
			snapshot.Orders.InconsistentStateCount,
		),
		fmt.Sprintf(
			"Funds overview: user balance liability $%.2f; %d enabled channels, %d with recorded balances, %d without balances, %d with low balances, %d with outdated balance data.",
			snapshot.Balances.UserLiabilityUSD,
			snapshot.Balances.EnabledChannels,
			snapshot.Balances.TrackedChannels,
			snapshot.Balances.UntrackedChannels,
			len(snapshot.Balances.LowChannels),
			len(snapshot.Balances.StaleChannels),
		),
		"Provider balance units may differ. Verify amounts against the upstream billing pages.",
	}
	return strings.Join(lines, "\n")
}

// modelUpdateHandler runs the scheduled upstream model update detection job.
type modelUpdateHandler struct{}

func (modelUpdateHandler) Type() string { return model.SystemTaskTypeModelUpdate }

func (modelUpdateHandler) Enabled() bool {
	return common.GetEnvOrDefaultBool("CHANNEL_UPSTREAM_MODEL_UPDATE_TASK_ENABLED", true)
}

func (modelUpdateHandler) Interval() time.Duration {
	intervalMinutes := common.GetEnvOrDefault(
		"CHANNEL_UPSTREAM_MODEL_UPDATE_TASK_INTERVAL_MINUTES",
		channelUpstreamModelUpdateTaskDefaultIntervalMinutes,
	)
	if intervalMinutes < 1 {
		intervalMinutes = channelUpstreamModelUpdateTaskDefaultIntervalMinutes
	}
	return time.Duration(intervalMinutes) * time.Minute
}

func (modelUpdateHandler) NewPayload() any { return nil }

// modelUpdateTaskPayload controls one model_update run. A scheduled run
// (Manual=false) respects the per-channel minimum check interval and may
// auto-apply detected models when a channel has auto-sync enabled. A manual
// "detect all" trigger sets Manual=true to reproduce the legacy detect-all
// semantics: force a re-check regardless of the interval and never auto-apply,
// so the admin reviews and applies changes explicitly.
type modelUpdateTaskPayload struct {
	Manual bool `json:"manual,omitempty"`
}

func (modelUpdateHandler) Run(ctx context.Context, task *model.SystemTask, runnerID string) {
	payload := modelUpdateTaskPayload{}
	if err := task.DecodePayload(&payload); err != nil {
		finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusFailed, nil, err)
		return
	}
	summary := runChannelUpstreamModelUpdateTaskOnce(ctx, payload.Manual, !payload.Manual, service.NewSystemTaskProgressReporter(task, runnerID))
	finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusSucceeded, summary, nil)
}

// midjourneyPollHandler runs one Midjourney polling pass per scheduled run.
// Enabled() folds the "are there unfinished tasks?" check into enablement so the
// scheduler creates no row when the system is idle; only when at least one
// Midjourney task is in progress does a row get scheduled.
type midjourneyPollHandler struct{}

func (midjourneyPollHandler) Type() string { return model.SystemTaskTypeMidjourneyPoll }

func (midjourneyPollHandler) Enabled() bool {
	return constant.UpdateTask && model.HasUnfinishedMidjourneyTasks()
}

func (midjourneyPollHandler) Interval() time.Duration { return 15 * time.Second }

func (midjourneyPollHandler) NewPayload() any { return nil }

func (midjourneyPollHandler) Run(ctx context.Context, task *model.SystemTask, runnerID string) {
	summary := runMidjourneyTaskUpdateOnce(ctx, service.NewSystemTaskProgressReporter(task, runnerID))
	finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusSucceeded, summary, nil)
}

// asyncTaskPollHandler runs one async-task (Suno/video) polling pass per
// scheduled run. Like midjourneyPollHandler, Enabled() folds in the unfinished
// task existence check so an idle system schedules no rows.
type asyncTaskPollHandler struct{}

func (asyncTaskPollHandler) Type() string { return model.SystemTaskTypeAsyncTaskPoll }

func (asyncTaskPollHandler) Enabled() bool {
	return constant.UpdateTask && model.HasUnfinishedSyncTasks()
}

func (asyncTaskPollHandler) Interval() time.Duration { return 15 * time.Second }

func (asyncTaskPollHandler) NewPayload() any { return nil }

func (asyncTaskPollHandler) Run(ctx context.Context, task *model.SystemTask, runnerID string) {
	summary := service.RunTaskPollingOnce(ctx, service.NewSystemTaskProgressReporter(task, runnerID))
	finishSystemTaskHandler(task, runnerID, model.SystemTaskStatusSucceeded, summary, nil)
}

func finishSystemTaskHandler(task *model.SystemTask, runnerID string, status model.SystemTaskStatus, result any, runErr error) {
	errorMessage := ""
	if runErr != nil {
		errorMessage = runErr.Error()
	}
	if err := model.FinishSystemTask(task.TaskID, runnerID, status, result, errorMessage); err != nil {
		common.SysLog(fmt.Sprintf("system task %s failed to persist result: %v", task.TaskID, err))
	}
}

// Daily retention runs independently of whether commerce alerts are enabled.
type growthCleanupHandler struct{}

func (growthCleanupHandler) Type() string            { return "growth_cleanup" }
func (growthCleanupHandler) Enabled() bool           { return true }
func (growthCleanupHandler) Interval() time.Duration { return 24 * time.Hour }
func (growthCleanupHandler) NewPayload() any         { return nil }
func (growthCleanupHandler) Run(ctx context.Context, task *model.SystemTask, runnerID string) {
	result := model.DB.WithContext(ctx).Where("created_at < ?", common.GetTimestamp()-90*86400).Delete(&model.GrowthEvent{})
	status := model.SystemTaskStatusSucceeded
	if result.Error != nil {
		status = model.SystemTaskStatusFailed
	}
	finishSystemTaskHandler(task, runnerID, status, map[string]int64{"deleted_events": result.RowsAffected}, result.Error)
}
