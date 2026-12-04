package system_setting

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/stretchr/testify/assert"
)

func TestPasskeySettingsGetEffectiveRPDisplayName(t *testing.T) {
	originalSystemName := common.SystemName
	common.SystemName = "Nexlane"
	t.Cleanup(func() {
		common.SystemName = originalSystemName
	})

	tests := []struct {
		name        string
		displayName string
		want        string
	}{
		{name: "blank uses system name", displayName: "", want: "Nexlane"},
		{name: "legacy default uses system name", displayName: "New API", want: "Nexlane"},
		{name: "custom name is preserved", displayName: "Nexlane Passkey", want: "Nexlane Passkey"},
		{name: "surrounding whitespace is trimmed", displayName: "  Nexlane  ", want: "Nexlane"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			settings := &PasskeySettings{RPDisplayName: tt.displayName}
			assert.Equal(t, tt.want, settings.GetEffectiveRPDisplayName())
		})
	}
}
