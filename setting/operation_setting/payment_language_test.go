package operation_setting

import (
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"testing"
)

func TestLegacyPaymentNamesKeepRoutingAndMinimumTopup(t *testing.T) {
	old := PayMethods
	t.Cleanup(func() { PayMethods = old })
	require.NoError(t, UpdatePayMethodsByJsonString(`[{"name":"支付宝","type":"alipay","min_topup":"50"},{"name":"微信","type":"wxpay"}]`))
	assert.Equal(t, "Alipay", PayMethods[0]["name"])
	assert.Equal(t, "alipay", PayMethods[0]["type"])
	assert.Equal(t, "50", PayMethods[0]["min_topup"])
	assert.Equal(t, "WeChat Pay", PayMethods[1]["name"])
	assert.Equal(t, "wxpay", PayMethods[1]["type"])
}
