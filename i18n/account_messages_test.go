package i18n

import (
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"testing"
)

func TestAccountEmailsUseEnglishForRetiredChinesePreferences(t *testing.T) {
	require.NoError(t, Init())
	args := map[string]any{"SystemName": "Nexlane", "Code": "TEST-CODE", "Minutes": 10, "Link": "https://example.com/reset"}
	assert.Equal(t, "Nexlane email verification", Translate("", "email.verification_subject", args))
	assert.Contains(t, Translate("en", "email.verification_body", args), "TEST-CODE")
	assert.Contains(t, Translate("en", "email.verification_body", args), "10 minutes")
	assert.Contains(t, Translate("en", "email.reset_body", args), "https://example.com/reset")
	assert.Equal(t, "Nexlane email verification", Translate("zh-CN", "email.verification_subject", args))
	assert.Equal(t, "Nexlane email verification", Translate("zh-TW", "email.verification_subject", args))
	assert.Equal(t, "Your balance is running low", Translate("", "notify.balance_low"))
}
