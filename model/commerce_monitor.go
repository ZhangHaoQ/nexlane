package model

import (
	"context"
	"math"

	"github.com/QuantumNous/new-api/common"
)

type CommerceOrderMonitorSummary struct {
	WindowStart            int64   `json:"window_start"`
	Total                  int64   `json:"total"`
	Pending                int64   `json:"pending"`
	Success                int64   `json:"success"`
	Failed                 int64   `json:"failed"`
	Expired                int64   `json:"expired"`
	SuccessMoney           float64 `json:"success_money"`
	StalePending           int64   `json:"stale_pending"`
	InconsistentStateCount int64   `json:"inconsistent_state_count"`
}

type CommerceChannelBalanceSignal struct {
	ID             int     `json:"id"`
	Name           string  `json:"name"`
	Balance        float64 `json:"balance"`
	UpdatedAt      int64   `json:"updated_at"`
	AgeSeconds     int64   `json:"age_seconds"`
	Low            bool    `json:"low"`
	Stale          bool    `json:"stale"`
	UnitUnverified bool    `json:"unit_unverified"`
}

type CommerceBalanceMonitorSummary struct {
	UserLiabilityQuota int64                          `json:"user_liability_quota"`
	UserLiabilityUSD   float64                        `json:"user_liability_usd"`
	EnabledChannels    int                            `json:"enabled_channels"`
	TrackedChannels    int                            `json:"tracked_channels"`
	UntrackedChannels  int                            `json:"untracked_channels"`
	LowChannels        []CommerceChannelBalanceSignal `json:"low_channels"`
	StaleChannels      []CommerceChannelBalanceSignal `json:"stale_channels"`
}

type CommerceMonitorSnapshot struct {
	CheckedAt  int64                         `json:"checked_at"`
	Orders     CommerceOrderMonitorSummary   `json:"orders"`
	Balances   CommerceBalanceMonitorSummary `json:"balances"`
	AlertCount int                           `json:"alert_count"`
	HasAlerts  bool                          `json:"has_alerts"`
}

func countTopUps(ctx context.Context, windowStart int64, status string) (int64, error) {
	var count int64
	query := DB.WithContext(ctx).Model(&TopUp{}).Where("create_time >= ?", windowStart)
	if status != "" {
		query = query.Where("status = ?", status)
	}
	err := query.Count(&count).Error
	return count, err
}

// GetCommerceMonitorSnapshot is read-only. Channel balances come from the last
// value already stored by a successful provider balance query; this function
// never calls an upstream API or changes an order/channel state.
func GetCommerceMonitorSnapshot(
	ctx context.Context,
	now int64,
	windowSeconds int64,
	stalePendingSeconds int64,
	balanceStaleSeconds int64,
	lowBalanceThreshold float64,
) (CommerceMonitorSnapshot, error) {
	if windowSeconds <= 0 {
		windowSeconds = 24 * 60 * 60
	}
	if stalePendingSeconds <= 0 {
		stalePendingSeconds = 30 * 60
	}
	if balanceStaleSeconds <= 0 {
		balanceStaleSeconds = 24 * 60 * 60
	}
	if lowBalanceThreshold < 0 || math.IsNaN(lowBalanceThreshold) || math.IsInf(lowBalanceThreshold, 0) {
		lowBalanceThreshold = 0
	}

	db := DB.WithContext(ctx)
	windowStart := now - windowSeconds
	snapshot := CommerceMonitorSnapshot{
		CheckedAt: now,
		Orders: CommerceOrderMonitorSummary{
			WindowStart: windowStart,
		},
		Balances: CommerceBalanceMonitorSummary{
			LowChannels:   []CommerceChannelBalanceSignal{},
			StaleChannels: []CommerceChannelBalanceSignal{},
		},
	}

	var err error
	if snapshot.Orders.Total, err = countTopUps(ctx, windowStart, ""); err != nil {
		return snapshot, err
	}
	if snapshot.Orders.Pending, err = countTopUps(ctx, windowStart, common.TopUpStatusPending); err != nil {
		return snapshot, err
	}
	if snapshot.Orders.Success, err = countTopUps(ctx, windowStart, common.TopUpStatusSuccess); err != nil {
		return snapshot, err
	}
	if snapshot.Orders.Failed, err = countTopUps(ctx, windowStart, common.TopUpStatusFailed); err != nil {
		return snapshot, err
	}
	if snapshot.Orders.Expired, err = countTopUps(ctx, windowStart, common.TopUpStatusExpired); err != nil {
		return snapshot, err
	}
	if err = db.Model(&TopUp{}).
		Select("COALESCE(SUM(money), 0)").
		Where("create_time >= ?", windowStart).
		Where("status = ?", common.TopUpStatusSuccess).
		Scan(&snapshot.Orders.SuccessMoney).Error; err != nil {
		return snapshot, err
	}
	if err = db.Model(&TopUp{}).
		Where("status = ? AND create_time < ?", common.TopUpStatusPending, now-stalePendingSeconds).
		Count(&snapshot.Orders.StalePending).Error; err != nil {
		return snapshot, err
	}
	if err = db.Model(&TopUp{}).
		Where("(status = ? AND complete_time <= 0) OR (status = ? AND complete_time > 0)",
			common.TopUpStatusSuccess, common.TopUpStatusPending).
		Count(&snapshot.Orders.InconsistentStateCount).Error; err != nil {
		return snapshot, err
	}

	if err = db.Model(&User{}).
		Select("COALESCE(SUM(quota), 0)").
		Where("status = ? AND role = ?", common.UserStatusEnabled, common.RoleCommonUser).
		Scan(&snapshot.Balances.UserLiabilityQuota).Error; err != nil {
		return snapshot, err
	}
	if common.QuotaPerUnit > 0 {
		snapshot.Balances.UserLiabilityUSD = float64(snapshot.Balances.UserLiabilityQuota) / common.QuotaPerUnit
	}

	var channels []Channel
	if err = db.Select("id", "name", "balance", "balance_updated_time").
		Where("status = ?", common.ChannelStatusEnabled).
		Order("id ASC").
		Find(&channels).Error; err != nil {
		return snapshot, err
	}
	snapshot.Balances.EnabledChannels = len(channels)
	for _, channel := range channels {
		if channel.BalanceUpdatedTime <= 0 {
			snapshot.Balances.UntrackedChannels++
			continue
		}
		snapshot.Balances.TrackedChannels++
		ageSeconds := now - channel.BalanceUpdatedTime
		if ageSeconds < 0 {
			ageSeconds = 0
		}
		signal := CommerceChannelBalanceSignal{
			ID:             channel.Id,
			Name:           channel.Name,
			Balance:        channel.Balance,
			UpdatedAt:      channel.BalanceUpdatedTime,
			AgeSeconds:     ageSeconds,
			Low:            channel.Balance <= lowBalanceThreshold,
			Stale:          ageSeconds >= balanceStaleSeconds,
			UnitUnverified: true,
		}
		if signal.Low {
			snapshot.Balances.LowChannels = append(snapshot.Balances.LowChannels, signal)
		}
		if signal.Stale {
			snapshot.Balances.StaleChannels = append(snapshot.Balances.StaleChannels, signal)
		}
	}

	if snapshot.Orders.StalePending > 0 {
		snapshot.AlertCount++
	}
	if snapshot.Orders.InconsistentStateCount > 0 {
		snapshot.AlertCount++
	}
	snapshot.AlertCount += len(snapshot.Balances.LowChannels)
	snapshot.AlertCount += len(snapshot.Balances.StaleChannels)
	snapshot.HasAlerts = snapshot.AlertCount > 0
	return snapshot, nil
}
