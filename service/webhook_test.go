package service

import (
	"context"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/relaykit/dto"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestIsFeishuWebhookURL(t *testing.T) {
	assert.True(t, isFeishuWebhookURL("https://open.feishu.cn/open-apis/bot/v2/hook/example"))
	assert.True(t, isFeishuWebhookURL("https://open.larksuite.com/open-apis/bot/v2/hook/example"))
	assert.False(t, isFeishuWebhookURL("http://open.feishu.cn/open-apis/bot/v2/hook/example"))
	assert.False(t, isFeishuWebhookURL("https://open.feishu.cn.evil.example/open-apis/bot/v2/hook/example"))
	assert.False(t, isFeishuWebhookURL("https://example.com/open-apis/bot/v2/hook/example"))
}

func TestBuildWebhookRequestPayloadForFeishu(t *testing.T) {
	payloadBytes, isFeishu, err := buildWebhookRequestPayload(
		"https://open.feishu.cn/open-apis/bot/v2/hook/example",
		"secret",
		dto.NewNotify("commerce_monitor", "Nexlane alert", "{{value}} stale order", []interface{}{1}),
		1_700_000_000,
	)
	require.NoError(t, err)
	assert.True(t, isFeishu)

	var payload feishuWebhookPayload
	require.NoError(t, common.Unmarshal(payloadBytes, &payload))
	assert.Equal(t, "1700000000", payload.Timestamp)
	assert.Equal(t, "fiWS2+gh28DOydAv7hzONH/mDn9+b1Y4Y5ivXWXy8vA=", payload.Sign)
	assert.Equal(t, "text", payload.MsgType)
	assert.Equal(t, "Nexlane alert\n1 stale order", payload.Content.Text)
}

func TestBuildWebhookRequestPayloadForFeishuWithoutSecret(t *testing.T) {
	payloadBytes, isFeishu, err := buildWebhookRequestPayload(
		"https://open.larksuite.com/open-apis/bot/v2/hook/example",
		"",
		dto.NewNotify("commerce_monitor", "Nexlane alert", "check balances", nil),
		1_700_000_000,
	)
	require.NoError(t, err)
	assert.True(t, isFeishu)

	var payload map[string]any
	require.NoError(t, common.Unmarshal(payloadBytes, &payload))
	assert.NotContains(t, payload, "timestamp")
	assert.NotContains(t, payload, "sign")
}

func TestValidateFeishuWebhookResponse(t *testing.T) {
	tests := []struct {
		name    string
		body    string
		wantErr string
	}{
		{name: "current success", body: `{"code":0,"msg":"success"}`},
		{name: "legacy success", body: `{"StatusCode":0,"StatusMessage":"success"}`},
		{name: "rejected", body: `{"code":19021,"msg":"sign match fail"}`, wantErr: "19021"},
		{name: "invalid", body: `{}`, wantErr: "missing a result code"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			resp := &http.Response{Body: io.NopCloser(strings.NewReader(tc.body))}
			err := validateFeishuWebhookResponse(resp)
			if tc.wantErr == "" {
				require.NoError(t, err)
				return
			}
			require.Error(t, err)
			assert.Contains(t, err.Error(), tc.wantErr)
		})
	}
}

type feishuTestTransport func(*http.Request) (*http.Response, error)

func (f feishuTestTransport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }
func TestOperationalFeishuRejectsHTTP200BusinessFailure(t *testing.T) {
	old := ssrfProtectedHTTPClient
	t.Cleanup(func() { ssrfProtectedHTTPClient = old })
	ssrfProtectedHTTPClient = &http.Client{Transport: feishuTestTransport(func(r *http.Request) (*http.Response, error) {
		_, ok := r.Context().Deadline()
		require.True(t, ok)
		var payload feishuInteractiveWebhookPayload
		raw, err := io.ReadAll(r.Body)
		require.NoError(t, err)
		require.NoError(t, common.Unmarshal(raw, &payload))
		require.Equal(t, "interactive", payload.MsgType)
		require.Equal(t, "red", payload.Card.Header.Template)
		require.NotEmpty(t, payload.Sign)
		require.Equal(t, "plain_text", payload.Card.Elements[0].Fields[0].Text.Tag)
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(`{"code":19021,"msg":"private-secret"}`))}, nil
	})}
	err := sendOperationalFeishu(context.Background(), "https://open.feishu.cn/open-apis/bot/v2/hook/test", "test-secret", dto.NewNotify("test", "Nexlane test", "No customer data", nil), 2)
	require.Error(t, err)
	require.Contains(t, err.Error(), "19021")
	require.NotContains(t, err.Error(), "private-secret")
}
func TestOperationalFeishuDoesNotFollowRedirects(t *testing.T) {
	old := ssrfProtectedHTTPClient
	t.Cleanup(func() { ssrfProtectedHTTPClient = old })
	ssrfProtectedHTTPClient = &http.Client{Transport: feishuTestTransport(func(r *http.Request) (*http.Response, error) {
		require.Equal(t, "open.feishu.cn", r.URL.Host)
		return &http.Response{StatusCode: 302, Header: http.Header{"Location": []string{"https://other.example/collect"}}, Body: io.NopCloser(strings.NewReader(""))}, nil
	})}
	require.ErrorContains(t, sendOperationalFeishu(context.Background(), "https://open.feishu.cn/open-apis/bot/v2/hook/test", "", dto.NewNotify("test", "Nexlane", "test", nil), 0), "302")
}
func TestFeishuURLRejectsAmbiguousDestinations(t *testing.T) {
	for _, url := range []string{"https://user@open.feishu.cn/open-apis/bot/v2/hook/test", "https://open.feishu.cn:8443/open-apis/bot/v2/hook/test", "https://open.feishu.cn/open-apis/bot/v2/hook/test?next=1", "https://open.feishu.cn/open-apis/bot/v2/hook/", "https://open.feishu.cn/open-apis/bot/v2/hook/a%2Fb"} {
		require.False(t, isFeishuWebhookURL(url), url)
	}
}
