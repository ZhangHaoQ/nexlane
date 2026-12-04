package model

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/QuantumNous/new-api/common"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Bodies contain generated operational summaries only, never raw provider data.
type FeishuNotification struct {
	ID            int64  `json:"id" gorm:"primaryKey"`
	EventKey      string `json:"event_key" gorm:"size:128;uniqueIndex"`
	Kind          string `json:"kind" gorm:"size:48"`
	Severity      int    `json:"severity"`
	Title         string `json:"title" gorm:"size:160"`
	Body          string `json:"body" gorm:"type:text"`
	SourceID      int    `json:"-" gorm:"index:idx_feishu_source,priority:2"`
	SourceType    string `json:"-" gorm:"size:32;index:idx_feishu_source,priority:1"`
	CreatedAt     int64  `json:"created_at" gorm:"autoCreateTime:false"`
	SentAt        int64  `json:"sent_at" gorm:"index"`
	Attempts      int    `json:"attempts"`
	NextAttemptAt int64  `json:"next_attempt_at" gorm:"index"`
	LastError     string `json:"last_error" gorm:"size:160"`
}

type FeishuMonitorCursor struct {
	Name      string `gorm:"primaryKey;size:64"`
	StartedAt int64
}

type StripeNotificationLink struct {
	PaymentIntent string `gorm:"primaryKey;size:128"`
	TradeNo       string `gorm:"size:255;index"`
}

func InsertFeishuNotification(tx *gorm.DB, n FeishuNotification) error {
	if n.EventKey == "" || len(n.EventKey) > 128 || len(n.Title) > 160 || len(n.Body) > 8000 || n.Severity < 0 || n.Severity > 2 {
		return errors.New("invalid operational notification")
	}
	if n.CreatedAt == 0 {
		n.CreatedAt = common.GetTimestamp()
	}
	return tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&n).Error
}

// Signal state and its durable notification are committed together. Delivery is
// tracked separately; transient webhook failures cannot consume the incident.
func QueueFeishuSignal(ctx context.Context, key string, active bool, severity int, title, body string, now int64) error {
	return DB.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		state := OperationalAlertState{Name: "feishu:" + key}
		err := tx.Where("name = ?", state.Name).First(&state).Error
		if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}
		signal := 0
		if active {
			signal = 1
		}
		if !ShouldDeliverOperationalAlert(state, signal, now) {
			return nil
		}
		if !active {
			severity = 0
			title = "Recovered: " + title
			body = "The previously reported condition was clear at this observation. Check the observation time below if delivery was delayed."
		}
		n := FeishuNotification{EventKey: fmt.Sprintf("signal:%s:%d:%d", key, now, signal), Kind: key, Severity: severity, Title: title, Body: body, CreatedAt: now}
		if err := InsertFeishuNotification(tx, n); err != nil {
			return err
		}
		state.Signal, state.SentAt = signal, now
		return tx.Clauses(clause.OnConflict{UpdateAll: true}).Create(&state).Error
	})
}

// Reconcile committed orders independently of payment callback delivery. The
// first activation starts now; subsequent runs catch up at most seven days.
func ReconcileFeishuTopUps(ctx context.Context, now int64) error {
	return DB.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		cursor := FeishuMonitorCursor{Name: "topup_activation", StartedAt: now}
		if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&cursor).Error; err != nil {
			return err
		}
		if err := tx.Where("name = ?", cursor.Name).First(&cursor).Error; err != nil {
			return err
		}
		since := cursor.StartedAt
		if since < now-7*86400 {
			since = now - 7*86400
		}
		var orders []TopUp
		seen := tx.Model(&FeishuNotification{}).Select("source_id").Where("source_type = ?", "topup_success")
		if err := tx.Where("status = ? AND complete_time >= ? AND complete_time <= ?", common.TopUpStatusSuccess, since, now).Where("id NOT IN (?)", seen).Order("complete_time ASC, id ASC").Limit(250).Find(&orders).Error; err != nil {
			return err
		}
		for _, o := range orders {
			// No username, email, provider identifiers or unverified currency symbols.
			body := fmt.Sprintf("API credits were recorded as paid.\nInternal order ID: %d\nRecorded order amount: %.2f (see the payment provider for currency)\nCompleted: %s\nOpen Wallet order history to reconcile.", o.Id, o.Money, time.Unix(o.CompleteTime, 0).UTC().Format(time.RFC3339))
			if err := InsertFeishuNotification(tx, FeishuNotification{EventKey: fmt.Sprintf("topup:%d", o.Id), Kind: "topup_success", Title: "Nexlane top-up completed", Body: body, SourceType: "topup_success", SourceID: o.Id, CreatedAt: now}); err != nil {
				return err
			}
		}
		return nil
	})
}

func NextFeishuNotifications(ctx context.Context, now int64) ([]FeishuNotification, error) {
	var rows []FeishuNotification
	err := DB.WithContext(ctx).Where("sent_at = 0 AND next_attempt_at <= ?", now).Where(`event_key NOT LIKE 'signal:%' OR NOT EXISTS (
 SELECT 1 FROM feishu_notifications AS earlier
 WHERE earlier.sent_at = 0 AND earlier.kind = feishu_notifications.kind
 AND earlier.id < feishu_notifications.id AND earlier.event_key LIKE 'signal:%'
 )`).Order("severity DESC, id ASC").Limit(10).Find(&rows).Error
	return rows, err
}
func FinishFeishuNotification(ctx context.Context, n FeishuNotification, now int64, delivered bool) error {
	updates := map[string]any{"attempts": n.Attempts + 1}
	if delivered {
		updates["sent_at"] = now
		updates["last_error"] = ""
	} else {
		delay := int64(60)
		for i := 0; i < n.Attempts && delay < 3600; i++ {
			delay *= 2
		}
		if delay > 3600 {
			delay = 3600
		}
		updates["next_attempt_at"] = now + delay
		updates["last_error"] = "Delivery failed; check bot settings, signing secret and network."
	}
	return DB.WithContext(ctx).Model(&FeishuNotification{}).Where("id = ? AND sent_at = 0", n.ID).Updates(updates).Error
}

type FeishuQueueStatus struct {
	Pending       int64 `json:"pending"`
	Retrying      int64 `json:"retrying"`
	OldestPending int64 `json:"oldest_pending"`
	LastDelivered int64 `json:"last_delivered"`
}

func GetFeishuQueueStatus(ctx context.Context) (FeishuQueueStatus, error) {
	result := FeishuQueueStatus{}
	db := DB.WithContext(ctx).Model(&FeishuNotification{}).Session(&gorm.Session{})
	if err := db.Where("sent_at = 0").Count(&result.Pending).Error; err != nil {
		return result, err
	}
	if err := db.Where("sent_at = 0 AND attempts > 0").Count(&result.Retrying).Error; err != nil {
		return result, err
	}
	if err := db.Where("sent_at = 0").Select("COALESCE(MIN(created_at), 0)").Scan(&result.OldestPending).Error; err != nil {
		return result, err
	}
	err := db.Select("COALESCE(MAX(sent_at), 0)").Scan(&result.LastDelivered).Error
	return result, err
}
