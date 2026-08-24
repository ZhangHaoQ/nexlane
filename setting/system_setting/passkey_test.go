package system_setting

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/stretchr/testify/assert"
)

func TestPasskeySettingsGetEffectiveRPDisplayName(t *testing.T) {
	originalSystemName := common.SystemName
	common.SystemName = "LakeLM"
	t.Cleanup(func() {
		common.SystemName = originalSystemName
	})

	tests := []struct {
		name        string
		displayName string
		want        string
	}{
		{name: "blank uses system name", displayName: "", want: "LakeLM"},
		{name: "legacy default uses system name", displayName: "New API", want: "LakeLM"},
		{name: "custom name is preserved", displayName: "LakeLM Passkey", want: "LakeLM Passkey"},
		{name: "surrounding whitespace is trimmed", displayName: "  LakeLM  ", want: "LakeLM"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			settings := &PasskeySettings{RPDisplayName: tt.displayName}
			assert.Equal(t, tt.want, settings.GetEffectiveRPDisplayName())
		})
	}
}
