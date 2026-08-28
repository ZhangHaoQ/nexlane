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
package controller

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"testing"

	"github.com/QuantumNous/new-api/setting"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/stripe/stripe-go/v81"
)

func TestGenStripeLinkUsesConfiguredPaymentMethodConfiguration(t *testing.T) {
	originalBackend := stripe.GetBackend(stripe.APIBackend)
	originalAPISecret := setting.StripeApiSecret
	originalPriceID := setting.StripePriceId
	originalConfigurationID := setting.StripePaymentMethodConfigurationId
	t.Cleanup(func() {
		stripe.SetBackend(stripe.APIBackend, originalBackend)
		setting.StripeApiSecret = originalAPISecret
		setting.StripePriceId = originalPriceID
		setting.StripePaymentMethodConfigurationId = originalConfigurationID
	})

	requests := make(chan url.Values, 2)
	server := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		assert.Equal(t, "/v1/checkout/sessions", request.URL.Path)
		assert.NoError(t, request.ParseForm())
		requests <- request.PostForm
		writer.Header().Set("Content-Type", "application/json")
		_, err := writer.Write([]byte(`{"id":"cs_test_123","object":"checkout.session","url":"https://checkout.stripe.test/session"}`))
		assert.NoError(t, err)
	}))
	t.Cleanup(server.Close)
	stripe.SetBackend(stripe.APIBackend, stripe.GetBackendWithConfig(stripe.APIBackend, &stripe.BackendConfig{
		HTTPClient:        server.Client(),
		MaxNetworkRetries: stripe.Int64(0),
		URL:               stripe.String(server.URL),
	}))

	setting.StripeApiSecret = "sk_test_123"
	setting.StripePriceId = "price_123"

	setting.StripePaymentMethodConfigurationId = "pmc_123ABC"
	link, err := genStripeLink("ref_configured", "", "", 5, "https://example.com/success", "https://example.com/cancel")
	require.NoError(t, err)
	assert.Equal(t, "https://checkout.stripe.test/session", link)
	configuredRequest := <-requests
	assert.Equal(t, "pmc_123ABC", configuredRequest.Get("payment_method_configuration"))

	setting.StripePaymentMethodConfigurationId = ""
	_, err = genStripeLink("ref_default", "", "", 5, "https://example.com/success", "https://example.com/cancel")
	require.NoError(t, err)
	defaultRequest := <-requests
	_, configured := defaultRequest["payment_method_configuration"]
	assert.False(t, configured)
}
