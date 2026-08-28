/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
package model

import (
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestUpdateOptionMapSetsStripePaymentMethodConfiguration(t *testing.T) {
	const key = "StripePaymentMethodConfigurationId"
	originalSetting := setting.StripePaymentMethodConfigurationId
	common.OptionMapRWMutex.Lock()
	originalOptionMap := common.OptionMap
	common.OptionMap = make(map[string]string)
	common.OptionMapRWMutex.Unlock()

	t.Cleanup(func() {
		setting.StripePaymentMethodConfigurationId = originalSetting
		common.OptionMapRWMutex.Lock()
		common.OptionMap = originalOptionMap
		common.OptionMapRWMutex.Unlock()
	})

	require.NoError(t, updateOptionMap(key, "pmc_123ABC"))
	assert.Equal(t, "pmc_123ABC", setting.StripePaymentMethodConfigurationId)
	common.OptionMapRWMutex.RLock()
	assert.Equal(t, "pmc_123ABC", common.OptionMap[key])
	common.OptionMapRWMutex.RUnlock()
}

func TestValidateStripePaymentMethodConfiguration(t *testing.T) {
	require.NoError(t, validateOptionValue("StripePaymentMethodConfigurationId", ""))
	require.NoError(t, validateOptionValue("StripePaymentMethodConfigurationId", "pmc_123ABC"))
	assert.Error(t, validateOptionValue("StripePaymentMethodConfigurationId", "pmc_"))
	assert.Error(t, validateOptionValue("StripePaymentMethodConfigurationId", " pmc_123ABC"))
	assert.Error(t, validateOptionValue("StripePaymentMethodConfigurationId", "price_123"))
	assert.Error(t, validateOptionValue("StripePaymentMethodConfigurationId", "pmc_bad-value"))
}
