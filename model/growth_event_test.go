package model

import (
	"context"
	"github.com/QuantumNous/new-api/common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"testing"
)

func TestGrowthValidationDoesNotAcceptSensitiveDimensions(t *testing.T) {
	valid := GrowthEvent{EventID: "51d6d309-6536-4c6e-853a-50b6df5f181c", Name: "page_view", Path: "/pricing", Source: "google"}
	require.NoError(t, ValidateGrowthEvent(valid))
	for _, change := range []func(*GrowthEvent){
		func(e *GrowthEvent) { e.Path = "/pricing?key=secret" },
		func(e *GrowthEvent) { e.Source = "person@example.com" },
		func(e *GrowthEvent) { e.Name = "prompt_content" },
		func(e *GrowthEvent) { e.EventID = "customer@example.com" },
	} {
		e := valid
		change(&e)
		assert.Error(t, ValidateGrowthEvent(e))
	}
}
func TestGrowthReportUsesCompletedPaymentsAndSeparateEventCounts(t *testing.T) {
	truncateTables(t)
	require.NoError(t, DB.AutoMigrate(&GrowthEvent{}))
	t.Cleanup(func() { DB.Exec("DELETE FROM growth_events") })
	ctx := context.Background()
	event := GrowthEvent{EventID: "51d6d309-6536-4c6e-853a-50b6df5f181c", Name: "page_view", Path: "/pricing", Source: "google"}
	require.NoError(t, InsertGrowthEvent(ctx, event, 1000))
	require.NoError(t, InsertGrowthEvent(ctx, event, 1001))
	require.NoError(t, DB.Create(&[]User{
		{Id: 701, Username: "growth-user", AffCode: "growth-user", Role: common.RoleCommonUser, CreatedAt: 1100},
		{Id: 702, Username: "growth-root", AffCode: "growth-root", Role: common.RoleRootUser, CreatedAt: 1100},
	}).Error)
	require.NoError(t, DB.Create(&[]Token{{UserId: 701, Key: "growth-test-key-one", CreatedTime: 1200}, {UserId: 701, Key: "growth-test-key-two", CreatedTime: 1200}}).Error)
	require.NoError(t, DB.Create(&[]TopUp{
		{UserId: 701, TradeNo: "growth-pending", Status: common.TopUpStatusPending, CreateTime: 1200},
		{UserId: 701, TradeNo: "growth-paid", Status: common.TopUpStatusSuccess, CreateTime: 1200, CompleteTime: 1300},
		{UserId: 702, TradeNo: "growth-admin", Status: common.TopUpStatusSuccess, CreateTime: 1200, CompleteTime: 1300},
		{UserId: 701, TradeNo: "growth-uncompleted", Status: common.TopUpStatusSuccess, CreateTime: 1200},
	}).Error)
	require.NoError(t, LOG_DB.Create(&[]Log{{UserId: 701, Type: LogTypeConsume, CreatedAt: 1400}, {UserId: 702, Type: LogTypeConsume, CreatedAt: 1400}, {UserId: 701, Type: LogTypeError, CreatedAt: 1400}}).Error)
	report, err := GetGrowthReport(ctx, 1000, 2000)
	require.NoError(t, err)
	assert.Equal(t, int64(1), report.Registrations)
	assert.Equal(t, int64(1), report.KeyCreators)
	assert.Equal(t, int64(1), report.PayingUsers)
	assert.Equal(t, int64(1), report.SuccessfulTopups)
	assert.Equal(t, int64(1), report.ActiveAPIUsers)
	assert.Equal(t, int64(1), report.APIRequests)
	require.Len(t, report.Events, 1)
	assert.Equal(t, int64(1), report.Events[0].Count)
}
func TestOperationalAlertDeduplicationAndRecovery(t *testing.T) {
	assert.False(t, ShouldDeliverOperationalAlert(OperationalAlertState{}, 0, 1000))
	assert.True(t, ShouldDeliverOperationalAlert(OperationalAlertState{}, 1, 1000))
	previous := OperationalAlertState{Signal: 1, SentAt: 1000}
	assert.False(t, ShouldDeliverOperationalAlert(previous, 1, 1599))
	assert.True(t, ShouldDeliverOperationalAlert(previous, 1, 4600))
	assert.True(t, ShouldDeliverOperationalAlert(previous, 3, 1001))
	assert.True(t, ShouldDeliverOperationalAlert(previous, 0, 1001))
	assert.False(t, ShouldDeliverOperationalAlert(OperationalAlertState{Signal: 0, SentAt: 1001}, 0, 5000))
}
