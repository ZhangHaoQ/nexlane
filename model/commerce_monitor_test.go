package model

import (
	"context"
	"testing"

	"github.com/QuantumNous/new-api/common"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestGetCommerceMonitorSnapshotReportsOrderAndBalanceRisks(t *testing.T) {
	truncateTables(t)

	now := int64(2_000_000)
	users := []User{
		{Id: 101, Username: "commerce-user-a", AffCode: "commerce-a", Role: common.RoleCommonUser, Status: common.UserStatusEnabled, Quota: 750_000},
		{Id: 102, Username: "commerce-user-b", AffCode: "commerce-b", Role: common.RoleCommonUser, Status: common.UserStatusEnabled, Quota: 250_000},
		{Id: 103, Username: "commerce-user-disabled", AffCode: "commerce-c", Role: common.RoleCommonUser, Status: common.UserStatusDisabled, Quota: 9_000_000},
		{Id: 104, Username: "commerce-root", AffCode: "commerce-d", Role: common.RoleRootUser, Status: common.UserStatusEnabled, Quota: 10_000_000},
	}
	require.NoError(t, DB.Create(&users).Error)

	topups := []TopUp{
		{UserId: 101, TradeNo: "recent-success", Status: common.TopUpStatusSuccess, Money: 5, CreateTime: now - 60, CompleteTime: now - 30},
		{UserId: 101, TradeNo: "stale-pending", Status: common.TopUpStatusPending, Money: 10, CreateTime: now - 3_600},
		{UserId: 102, TradeNo: "recent-failed", Status: common.TopUpStatusFailed, Money: 8, CreateTime: now - 120},
		{UserId: 102, TradeNo: "broken-success", Status: common.TopUpStatusSuccess, Money: 3, CreateTime: now - 180, CompleteTime: 0},
		{UserId: 102, TradeNo: "old-expired", Status: common.TopUpStatusExpired, Money: 7, CreateTime: now - 2*24*60*60},
	}
	require.NoError(t, DB.Create(&topups).Error)

	channels := []Channel{
		{Id: 1, Name: "low-and-stale", Status: common.ChannelStatusEnabled, Balance: 2, BalanceUpdatedTime: now - 2*60*60},
		{Id: 2, Name: "healthy", Status: common.ChannelStatusEnabled, Balance: 50, BalanceUpdatedTime: now - 60},
		{Id: 3, Name: "untracked", Status: common.ChannelStatusEnabled},
		{Id: 4, Name: "disabled", Status: common.ChannelStatusManuallyDisabled, Balance: 1, BalanceUpdatedTime: now - 3*60*60},
	}
	require.NoError(t, DB.Create(&channels).Error)

	previousQuotaPerUnit := common.QuotaPerUnit
	common.QuotaPerUnit = 500_000
	t.Cleanup(func() { common.QuotaPerUnit = previousQuotaPerUnit })

	snapshot, err := GetCommerceMonitorSnapshot(context.Background(), now, 24*60*60, 30*60, 60*60, 5)
	require.NoError(t, err)

	assert.Equal(t, int64(4), snapshot.Orders.Total)
	assert.Equal(t, int64(2), snapshot.Orders.Success)
	assert.Equal(t, int64(1), snapshot.Orders.Pending)
	assert.Equal(t, int64(1), snapshot.Orders.Failed)
	assert.Equal(t, int64(0), snapshot.Orders.Expired)
	assert.InDelta(t, 8, snapshot.Orders.SuccessMoney, 0.001)
	assert.Equal(t, int64(1), snapshot.Orders.StalePending)
	assert.Equal(t, int64(1), snapshot.Orders.InconsistentStateCount)

	assert.Equal(t, int64(1_000_000), snapshot.Balances.UserLiabilityQuota)
	assert.InDelta(t, 2, snapshot.Balances.UserLiabilityUSD, 0.001)
	assert.Equal(t, 3, snapshot.Balances.EnabledChannels)
	assert.Equal(t, 2, snapshot.Balances.TrackedChannels)
	assert.Equal(t, 1, snapshot.Balances.UntrackedChannels)
	require.Len(t, snapshot.Balances.LowChannels, 1)
	assert.Equal(t, "low-and-stale", snapshot.Balances.LowChannels[0].Name)
	require.Len(t, snapshot.Balances.StaleChannels, 1)
	assert.Equal(t, "low-and-stale", snapshot.Balances.StaleChannels[0].Name)
	assert.Equal(t, 4, snapshot.AlertCount)
	assert.True(t, snapshot.HasAlerts)
}

func TestGetCommerceMonitorSnapshotTreatsUntrackedBalancesAsInformational(t *testing.T) {
	truncateTables(t)

	now := int64(3_000_000)
	require.NoError(t, DB.Create(&Channel{
		Id: 1, Name: "no-balance-api", Status: common.ChannelStatusEnabled,
	}).Error)

	snapshot, err := GetCommerceMonitorSnapshot(context.Background(), now, 24*60*60, 30*60, 60*60, 5)
	require.NoError(t, err)
	assert.Equal(t, 1, snapshot.Balances.UntrackedChannels)
	assert.Empty(t, snapshot.Balances.LowChannels)
	assert.Empty(t, snapshot.Balances.StaleChannels)
	assert.Zero(t, snapshot.AlertCount)
	assert.False(t, snapshot.HasAlerts)
}
