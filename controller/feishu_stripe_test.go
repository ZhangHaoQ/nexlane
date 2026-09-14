package controller

import (
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/setting"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"
)

func TestInvalidStripeSignatureCannotReachFeishuQueue(t *testing.T) {
	confirmPaymentComplianceForTest(t)
	oldKey, oldSecret, oldPrice, oldDB := setting.StripeApiSecret, setting.StripeWebhookSecret, setting.StripePriceId, model.DB
	t.Cleanup(func() {
		setting.StripeApiSecret, setting.StripeWebhookSecret, setting.StripePriceId, model.DB = oldKey, oldSecret, oldPrice, oldDB
	})
	setting.StripeApiSecret, setting.StripeWebhookSecret, setting.StripePriceId = "sk_test_fake", "whsec_fake", "price_fake"
	// Any attempt to access the queue would fail; signature rejection must happen first.
	model.DB = nil
	t.Setenv("LAKELM_FEISHU_WEBHOOK_URL", "https://open.feishu.cn/open-apis/bot/v2/hook/test")
	response := httptest.NewRecorder()
	ctx, _ := gin.CreateTestContext(response)
	ctx.Request = httptest.NewRequest("POST", "/api/stripe/webhook", strings.NewReader(`{"id":"evt_fake","type":"charge.refunded","data":{"object":{"payment_intent":"pi_fake"}}}`))
	ctx.Request.Header.Set("Stripe-Signature", "invalid")
	require.NotPanics(t, func() { StripeWebhook(ctx) })
	require.Equal(t, 400, response.Code)
}
