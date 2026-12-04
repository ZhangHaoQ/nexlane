package service

import (
	"context"
	"errors"
	"fmt"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/stripe/stripe-go/v81"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Call only AFTER Stripe signature verification. Only events associated with a
// local Stripe top-up may produce a notice; unrelated shared-account events are
// ignored. A notice never refunds, credits or otherwise changes an order.
func QueueVerifiedStripeNotice(ctx context.Context, event stripe.Event) error {
	if event.Data == nil || event.ID == "" {
		return nil
	}
	object := event.Data.Object
	reference, _ := object["client_reference_id"].(string)
	if metadata, ok := object["metadata"].(map[string]interface{}); ok && reference == "" {
		reference, _ = metadata["nexlane_order_ref"].(string)
	}
	intent, _ := object["payment_intent"].(string)
	if objectType, _ := object["object"].(string); objectType == "payment_intent" {
		intent, _ = object["id"].(string)
	}
	db := model.DB.WithContext(ctx)
	if reference == "" && intent != "" {
		var link model.StripeNotificationLink
		err := db.Where("payment_intent = ?", intent).First(&link).Error
		if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}
		reference = link.TradeNo
	}
	if reference == "" {
		return nil
	}
	var order model.TopUp
	err := db.Where("trade_no = ? AND (payment_provider = ? OR payment_method = ?)", reference, model.PaymentProviderStripe, model.PaymentMethodStripe).First(&order).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil
	}
	if err != nil {
		return err
	}
	return db.Transaction(func(tx *gorm.DB) error {
		if intent != "" {
			if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&model.StripeNotificationLink{PaymentIntent: intent, TradeNo: reference}).Error; err != nil {
				return err
			}
		}
		title := ""
		severity := 1
		switch string(event.Type) {
		case "payment_intent.payment_failed", "checkout.session.async_payment_failed":
			title = "Nexlane Stripe payment failed"
		case "charge.refunded":
			title = "Nexlane Stripe refund reported"
			severity = 2
		case "charge.dispute.created":
			title = "Nexlane Stripe payment dispute opened"
			severity = 2
		case "charge.dispute.closed":
			title = "Nexlane Stripe payment dispute closed"
		case "checkout.session.completed", "checkout.session.async_payment_succeeded":
			paid, _ := object["payment_status"].(string)
			if paid == "paid" && order.Status != common.TopUpStatusSuccess {
				title = "Nexlane paid checkout needs credit reconciliation"
				severity = 2
			}
		}
		if title == "" {
			return nil
		}
		mode := "TEST"
		if event.Livemode {
			mode = "LIVE"
		}
		body := fmt.Sprintf("Stripe mode: %s\nEvent: %s\nInternal top-up order ID: %d\nReview the Stripe dashboard and local ledger. This is a notification only; refunds, disputes and credit adjustments require separate reconciliation.", mode, event.Type, order.Id)
		return model.InsertFeishuNotification(tx, model.FeishuNotification{EventKey: "stripe:" + common.Sha1([]byte(event.ID)), Kind: "stripe_risk", Severity: severity, Title: title, Body: body})
	})
}
