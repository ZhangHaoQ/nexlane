package model

import (
	"github.com/stretchr/testify/assert"
	"testing"
)

func TestLegacyLogTranslationPreservesAmountsAndCustomerText(t *testing.T) {
	assert.Equal(t, "Creem top-up completed. Credits: 20, amount paid: 20.00", normalizeLegacyLogContent("使用Creem充值成功，充值额度: 20，支付金额：20.00"))
	assert.Equal(t, "Subscription purchased. Plan: 私人套餐, amount paid: 9.50, payment method: stripe", normalizeLegacyLogContent("订阅购买成功，套餐: 私人套餐，支付金额: 9.50，支付方式: stripe"))
	assert.Equal(t, "客户自行输入的备注", normalizeLegacyLogContent("客户自行输入的备注"))
	assert.Equal(t, "Upstream error 503", normalizeLegacyLogContent("Upstream error 503"))
}
