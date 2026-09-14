package service

import (
	"fmt"
	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/relaykit/dto"
)

// Unlike fire-and-forget notifications, operational checks must surface failed
// or missing delivery configuration so the system task can retry next run.
func DeliverRootNotification(kind, subject, content string) error {
	var rootUser model.User
	if err := model.DB.Where("role = ?", common.RoleRootUser).First(&rootUser).Error; err != nil {
		return fmt.Errorf("root notification recipient is unavailable")
	}
	root := rootUser.ToBaseUser()
	settings := root.GetSetting()
	switch settings.NotifyType {
	case "", dto.NotifyTypeEmail:
		if settings.NotificationEmail == "" && root.Email == "" {
			return fmt.Errorf("root notification email is not configured")
		}
	case dto.NotifyTypeWebhook:
		if settings.WebhookUrl == "" {
			return fmt.Errorf("root notification webhook is not configured")
		}
	case dto.NotifyTypeBark:
		if settings.BarkUrl == "" {
			return fmt.Errorf("root notification Bark URL is not configured")
		}
	case dto.NotifyTypeGotify:
		if settings.GotifyUrl == "" || settings.GotifyToken == "" {
			return fmt.Errorf("root notification Gotify is not configured")
		}
	default:
		return fmt.Errorf("unsupported root notification channel")
	}
	return NotifyUser(root.Id, root.Email, settings, dto.NewNotify(kind, subject, content, nil))
}
