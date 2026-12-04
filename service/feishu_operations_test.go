package service

import (
	"context"
	"errors"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/glebarez/sqlite"
	"github.com/stretchr/testify/require"
	"github.com/stripe/stripe-go/v81"
	"gorm.io/gorm"
)

func setupFeishuDB(t *testing.T) {
	t.Helper()
	oldDB, oldLog, oldLogging := model.DB, model.LOG_DB, common.LogConsumeEnabled
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{})
	require.NoError(t, err)
	sqlDB, err := db.DB()
	require.NoError(t, err)
	sqlDB.SetMaxOpenConns(1)
	model.DB, model.LOG_DB, common.LogConsumeEnabled = db, db, true
	t.Cleanup(func() {
		model.DB, model.LOG_DB, common.LogConsumeEnabled = oldDB, oldLog, oldLogging
		_ = sqlDB.Close()
	})
	require.NoError(t, db.AutoMigrate(&model.FeishuNotification{}, &model.FeishuMonitorCursor{}, &model.StripeNotificationLink{}, &model.OperationalAlertState{}, &model.TopUp{}, &model.Channel{}, &model.User{}, &model.Log{}, &model.SystemTask{}))
}
func TestFeishuSignalsDeduplicateAndRecover(t *testing.T) {
	setupFeishuDB(t)
	ctx := context.Background()
	now := int64(2_000_000)
	require.NoError(t, model.QueueFeishuSignal(ctx, "balance", false, 2, "Balance", "clear", now))
	require.NoError(t, model.QueueFeishuSignal(ctx, "balance", true, 2, "Balance", "low", now))
	require.NoError(t, model.QueueFeishuSignal(ctx, "balance", true, 2, "Balance", "low", now+60))
	require.NoError(t, model.QueueFeishuSignal(ctx, "balance", false, 2, "Balance", "Balance remains depleted.", now+120))
	var rows []model.FeishuNotification
	require.NoError(t, model.DB.Order("id").Find(&rows).Error)
	require.Len(t, rows, 2)
	require.Equal(t, 2, rows[0].Severity)
	require.Equal(t, 0, rows[1].Severity)
	require.Contains(t, rows[1].Title, "Recovered")
	require.NotContains(t, rows[1].Body, "Balance remains depleted.")
}
func TestFeishuTopUpsStartAtActivationAndCatchUpOnce(t *testing.T) {
	setupFeishuDB(t)
	ctx := context.Background()
	now := int64(2_000_000)
	orders := []model.TopUp{{TradeNo: "old", Status: common.TopUpStatusSuccess, CompleteTime: now - 1}, {TradeNo: "new", Status: common.TopUpStatusSuccess, CompleteTime: now + 60, Money: 10}, {TradeNo: "pending", Status: common.TopUpStatusPending, CompleteTime: now + 60}}
	require.NoError(t, model.DB.Create(&orders).Error)
	require.NoError(t, model.ReconcileFeishuTopUps(ctx, now))
	require.NoError(t, model.ReconcileFeishuTopUps(ctx, now+120))
	require.NoError(t, model.ReconcileFeishuTopUps(ctx, now+180))
	var rows []model.FeishuNotification
	require.NoError(t, model.DB.Find(&rows).Error)
	require.Len(t, rows, 1)
	require.Equal(t, orders[1].Id, rows[0].SourceID)
}
func TestFeishuFailedDeliveryStaysQueuedThenSucceeds(t *testing.T) {
	setupFeishuDB(t)
	ctx := context.Background()
	now := common.GetTimestamp()
	require.NoError(t, model.InsertFeishuNotification(model.DB, model.FeishuNotification{EventKey: "retry", Title: "alert"}))
	sent, err := DispatchFeishuNotifications(ctx, now, func(context.Context, model.FeishuNotification) error { return errors.New("do not persist secret") })
	require.Error(t, err)
	require.Zero(t, sent)
	status, err := model.GetFeishuQueueStatus(ctx)
	require.NoError(t, err)
	require.Equal(t, int64(1), status.Pending)
	require.Equal(t, int64(1), status.Retrying)
	ready, err := model.NextFeishuNotifications(ctx, now)
	require.NoError(t, err)
	require.Empty(t, ready)
	sent, err = DispatchFeishuNotifications(ctx, now+120, func(context.Context, model.FeishuNotification) error { return nil })
	require.NoError(t, err)
	require.Equal(t, 1, sent)
	status, err = model.GetFeishuQueueStatus(ctx)
	require.NoError(t, err)
	require.Zero(t, status.Pending)
	require.Zero(t, status.Retrying)
	require.Positive(t, status.LastDelivered)
}
func TestFeishuErrorRateRequiresEnoughEvidenceToRecover(t *testing.T) {
	setupFeishuDB(t)
	ctx := context.Background()
	now := int64(2_000_000)
	for i := 0; i < 20; i++ {
		kind := model.LogTypeConsume
		if i < 5 {
			kind = model.LogTypeError
		}
		require.NoError(t, model.DB.Create(&model.Log{Type: kind, CreatedAt: now}).Error)
	}
	require.NoError(t, CollectFeishuOperations(ctx, now))
	state, err := model.GetOperationalAlertState(ctx, "feishu:api_errors")
	require.NoError(t, err)
	require.Equal(t, 1, state.Signal)
	require.NoError(t, CollectFeishuOperations(ctx, now+1000))
	state, err = model.GetOperationalAlertState(ctx, "feishu:api_errors")
	require.NoError(t, err)
	require.Equal(t, 1, state.Signal, "silence is not evidence of recovery")
	for i := 0; i < 20; i++ {
		require.NoError(t, model.DB.Create(&model.Log{Type: model.LogTypeConsume, CreatedAt: now + 1100}).Error)
	}
	require.NoError(t, CollectFeishuOperations(ctx, now+1100))
	state, err = model.GetOperationalAlertState(ctx, "feishu:api_errors")
	require.NoError(t, err)
	require.Zero(t, state.Signal)
}
func TestStripeNoticesAssociateLocalOrdersAndDeduplicate(t *testing.T) {
	setupFeishuDB(t)
	ctx := context.Background()
	order := model.TopUp{TradeNo: "local", PaymentProvider: model.PaymentProviderStripe, Status: common.TopUpStatusSuccess}
	require.NoError(t, model.DB.Create(&order).Error)
	event := stripe.Event{ID: "evt_checkout", Type: "checkout.session.completed", Data: &stripe.EventData{Object: map[string]interface{}{"client_reference_id": "local", "payment_intent": "pi_local", "payment_status": "paid"}}}
	require.NoError(t, QueueVerifiedStripeNotice(ctx, event))
	event = stripe.Event{ID: "evt_refund", Type: "charge.refunded", Data: &stripe.EventData{Object: map[string]interface{}{"payment_intent": "pi_local"}}}
	require.NoError(t, QueueVerifiedStripeNotice(ctx, event))
	require.NoError(t, QueueVerifiedStripeNotice(ctx, event))
	event.ID = "evt_unrelated"
	event.Data.Object["payment_intent"] = "pi_other"
	require.NoError(t, QueueVerifiedStripeNotice(ctx, event))
	var rows []model.FeishuNotification
	require.NoError(t, model.DB.Find(&rows).Error)
	require.Len(t, rows, 1)
	require.Contains(t, rows[0].Title, "refund")
	var unchanged model.TopUp
	require.NoError(t, model.DB.First(&unchanged, order.Id).Error)
	require.Equal(t, common.TopUpStatusSuccess, unchanged.Status)
}

func TestFeishuIncidentOrderingDoesNotDeliverOldRecoveryAfterNewIncident(t *testing.T) {
	setupFeishuDB(t)
	ctx := context.Background()
	now := common.GetTimestamp()
	require.NoError(t, model.QueueFeishuSignal(ctx, "balance", true, 2, "Balance", "low", now))
	require.NoError(t, model.QueueFeishuSignal(ctx, "balance", false, 2, "Balance", "clear", now+1))
	require.NoError(t, model.QueueFeishuSignal(ctx, "balance", true, 2, "Balance", "low again", now+2))
	for _, severity := range []int{2, 0, 2} {
		rows, err := model.NextFeishuNotifications(ctx, now+3)
		require.NoError(t, err)
		require.Len(t, rows, 1)
		require.Equal(t, severity, rows[0].Severity)
		require.NoError(t, model.FinishFeishuNotification(ctx, rows[0], now+3, true))
	}
}

func TestStripeFailedIntentMetadataAndPaidPendingCheckoutRequireReview(t *testing.T) {
	setupFeishuDB(t)
	ctx := context.Background()
	order := model.TopUp{TradeNo: "pending-local", PaymentProvider: model.PaymentProviderStripe, Status: common.TopUpStatusPending}
	require.NoError(t, model.DB.Create(&order).Error)
	event := stripe.Event{ID: "evt_failed", Type: "payment_intent.payment_failed", Data: &stripe.EventData{Object: map[string]interface{}{"object": "payment_intent", "id": "pi_failed", "metadata": map[string]interface{}{"nexlane_order_ref": "pending-local"}}}}
	require.NoError(t, QueueVerifiedStripeNotice(ctx, event))
	event = stripe.Event{ID: "evt_paid", Type: "checkout.session.completed", Data: &stripe.EventData{Object: map[string]interface{}{"client_reference_id": "pending-local", "payment_status": "paid"}}}
	require.NoError(t, QueueVerifiedStripeNotice(ctx, event))
	var rows []model.FeishuNotification
	require.NoError(t, model.DB.Order("id").Find(&rows).Error)
	require.Len(t, rows, 2)
	require.Equal(t, 1, rows[0].Severity)
	require.Contains(t, rows[0].Title, "failed")
	require.Equal(t, 2, rows[1].Severity)
	require.Contains(t, rows[1].Title, "reconciliation")
	var unchanged model.TopUp
	require.NoError(t, model.DB.First(&unchanged, order.Id).Error)
	require.Equal(t, common.TopUpStatusPending, unchanged.Status)
}
