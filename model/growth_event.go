package model

import (
	"context"
	"errors"
	"github.com/QuantumNous/new-api/common"
	"gorm.io/gorm/clause"
	"regexp"
)

// No visitor identifier, IP, referrer, query string, or account ID is collected.
// EventID only deduplicates retries of this individual event.
type GrowthEvent struct {
	EventID   string `json:"event_id" gorm:"primaryKey;size:36"`
	Name      string `json:"name" gorm:"size:32"`
	Path      string `json:"path" gorm:"size:64"`
	Source    string `json:"source" gorm:"size:24"`
	CreatedAt int64  `json:"-" gorm:"index;autoCreateTime:false"`
}

var growthUUID = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`)
var growthPaths = map[string]bool{"/": true, "/about": true, "/docs": true, "/pricing": true, "/pricing/model": true, "/sign-up": true, "/sign-in": true, "/wallet": true, "/keys": true, "/roleplay-ai-api": true, "/character-chat-api": true, "/ai-companion-api": true, "/openai-compatible-api": true, "/llm-cost-calculator": true}
var growthNames = map[string]bool{"page_view": true, "support_click": true, "signup_click": true, "docs_click": true, "pricing_click": true, "wallet_click": true}
var growthSources = map[string]bool{"unattributed": true, "google": true, "bing": true, "reddit": true, "x": true, "github": true, "youtube": true, "newsletter": true, "other": true}

func ValidateGrowthEvent(event GrowthEvent) error {
	if !growthUUID.MatchString(event.EventID) || !growthNames[event.Name] || !growthPaths[event.Path] || !growthSources[event.Source] {
		return errors.New("invalid analytics event")
	}
	return nil
}
func InsertGrowthEvent(ctx context.Context, event GrowthEvent, now int64) error {
	if err := ValidateGrowthEvent(event); err != nil {
		return err
	}
	event.CreatedAt = now
	return DB.WithContext(ctx).Clauses(clause.OnConflict{DoNothing: true}).Create(&event).Error
}

type GrowthEventCount struct {
	Name   string `json:"name"`
	Path   string `json:"path"`
	Source string `json:"source"`
	Count  int64  `json:"count"`
}
type GrowthReport struct {
	Since               int64              `json:"since"`
	Until               int64              `json:"until"`
	Events              []GrowthEventCount `json:"events"`
	Registrations       int64              `json:"registrations"`
	KeyCreators         int64              `json:"key_creators"`
	PayingUsers         int64              `json:"paying_users"`
	SuccessfulTopups    int64              `json:"successful_topups"`
	ActiveAPIUsers      int64              `json:"active_api_users"`
	APIRequests         int64              `json:"api_requests"`
	UsageLoggingEnabled bool               `json:"usage_logging_enabled"`
}

// Period totals, not a user-linked funnel. Payments use completed orders; usage
// reads LOG_DB independently, so installations with a separate log DB work.
func GetGrowthReport(ctx context.Context, since, until int64) (GrowthReport, error) {
	r := GrowthReport{Since: since, Until: until, Events: []GrowthEventCount{}, UsageLoggingEnabled: common.LogConsumeEnabled}
	db := DB.WithContext(ctx)
	if err := db.Model(&GrowthEvent{}).Select("name, path, source, COUNT(*) AS count").Where("created_at >= ? AND created_at < ?", since, until).Group("name, path, source").Order("count DESC").Scan(&r.Events).Error; err != nil {
		return r, err
	}
	users := db.Model(&User{}).Select("id").Where("role = ?", common.RoleCommonUser)
	if err := db.Model(&User{}).Where("role = ? AND created_at >= ? AND created_at < ?", common.RoleCommonUser, since, until).Count(&r.Registrations).Error; err != nil {
		return r, err
	}
	if err := db.Model(&Token{}).Where("user_id IN (?) AND created_time >= ? AND created_time < ?", users, since, until).Distinct("user_id").Count(&r.KeyCreators).Error; err != nil {
		return r, err
	}
	paid := db.Model(&TopUp{}).Where("user_id IN (?) AND status = ? AND complete_time >= ? AND complete_time < ?", users, common.TopUpStatusSuccess, since, until)
	if err := paid.Count(&r.SuccessfulTopups).Error; err != nil {
		return r, err
	}
	if err := paid.Distinct("user_id").Count(&r.PayingUsers).Error; err != nil {
		return r, err
	}
	// Exclude administrator IDs without joining across databases. Deleted users'
	// historical logs remain aggregate usage, as explained in the report.
	var admins []int
	if err := db.Unscoped().Model(&User{}).Where("role > ?", common.RoleCommonUser).Pluck("id", &admins).Error; err != nil {
		return r, err
	}
	usage := LOG_DB.WithContext(ctx).Model(&Log{}).Where("type = ? AND created_at >= ? AND created_at < ?", LogTypeConsume, since, until)
	if len(admins) > 0 {
		usage = usage.Where("user_id NOT IN ?", admins)
	}
	if err := usage.Count(&r.APIRequests).Error; err != nil {
		return r, err
	}
	if err := usage.Distinct("user_id").Count(&r.ActiveAPIUsers).Error; err != nil {
		return r, err
	}
	return r, nil
}
