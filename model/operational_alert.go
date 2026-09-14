package model

import (
	"context"
	"errors"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type OperationalAlertState struct {
	Name   string `gorm:"primaryKey;size:64"`
	Signal int
	SentAt int64
}

// A category change sends immediately; continuing issues repeat hourly.
// Healthy snapshots only send a recovery after a delivered alert.
func ShouldDeliverOperationalAlert(previous OperationalAlertState, signal int, now int64) bool {
	if signal == 0 {
		return previous.Signal != 0
	}
	return previous.Signal != signal || now-previous.SentAt >= 3600
}
func GetOperationalAlertState(ctx context.Context, name string) (OperationalAlertState, error) {
	state := OperationalAlertState{Name: name}
	err := DB.WithContext(ctx).Where("name = ?", name).First(&state).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		err = nil
	}
	return state, err
}
func SaveOperationalAlertState(ctx context.Context, state OperationalAlertState) error {
	return DB.WithContext(ctx).Clauses(clause.OnConflict{UpdateAll: true}).Create(&state).Error
}
