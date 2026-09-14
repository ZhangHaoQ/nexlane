package service

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/relaykit/dto"
	"github.com/QuantumNous/new-api/setting/system_setting"
)

// WebhookPayload webhook 通知的负载数据
type WebhookPayload struct {
	Type      string        `json:"type"`
	Title     string        `json:"title"`
	Content   string        `json:"content"`
	Values    []interface{} `json:"values,omitempty"`
	Timestamp int64         `json:"timestamp"`
}

type feishuWebhookContent struct {
	Text string `json:"text"`
}

type feishuWebhookPayload struct {
	Timestamp string               `json:"timestamp,omitempty"`
	Sign      string               `json:"sign,omitempty"`
	MsgType   string               `json:"msg_type"`
	Content   feishuWebhookContent `json:"content"`
}

type feishuInteractiveWebhookPayload struct {
	Timestamp string                `json:"timestamp,omitempty"`
	Sign      string                `json:"sign,omitempty"`
	MsgType   string                `json:"msg_type"`
	Card      feishuInteractiveCard `json:"card"`
}

type feishuCardText struct {
	Tag     string `json:"tag"`
	Content string `json:"content"`
}

type feishuCardField struct {
	IsShort bool           `json:"is_short"`
	Text    feishuCardText `json:"text"`
}

type feishuCardElement struct {
	Tag      string            `json:"tag"`
	Fields   []feishuCardField `json:"fields,omitempty"`
	Elements []feishuCardText  `json:"elements,omitempty"`
}

type feishuCardHeader struct {
	Template string         `json:"template"`
	Title    feishuCardText `json:"title"`
}

type feishuInteractiveCard struct {
	Config struct {
		WideScreenMode bool `json:"wide_screen_mode"`
	} `json:"config"`
	Header   feishuCardHeader    `json:"header"`
	Elements []feishuCardElement `json:"elements"`
}

type feishuWebhookResponse struct {
	Code          *int   `json:"code"`
	Message       string `json:"msg"`
	StatusCode    *int   `json:"StatusCode"`
	StatusMessage string `json:"StatusMessage"`
}

// generateSignature 生成 webhook 签名
func generateSignature(secret string, payload []byte) string {
	h := hmac.New(sha256.New, []byte(secret))
	h.Write(payload)
	return hex.EncodeToString(h.Sum(nil))
}

func generateFeishuSignature(timestamp int64, secret string) string {
	stringToSign := fmt.Sprintf("%d\n%s", timestamp, secret)
	h := hmac.New(sha256.New, []byte(stringToSign))
	return base64.StdEncoding.EncodeToString(h.Sum(nil))
}

func isFeishuWebhookURL(rawURL string) bool {
	parsed, err := url.Parse(rawURL)
	if err != nil || parsed.Scheme != "https" || parsed.User != nil || parsed.RawQuery != "" || parsed.Fragment != "" || (parsed.Port() != "" && parsed.Port() != "443") {
		return false
	}
	host := strings.ToLower(parsed.Hostname())
	if host != "open.feishu.cn" && host != "open.larksuite.com" {
		return false
	}
	suffix := strings.TrimPrefix(parsed.Path, "/open-apis/bot/v2/hook/")
	return suffix != parsed.Path && suffix != "" && !strings.ContainsAny(suffix, "/%")
}

func renderWebhookContent(data dto.Notify) string {
	content := data.Content
	for _, value := range data.Values {
		content = strings.Replace(content, dto.ContentValueParam, fmt.Sprintf("%v", value), 1)
	}
	return content
}

func buildWebhookRequestPayload(webhookURL string, secret string, data dto.Notify, timestamp int64) ([]byte, bool, error) {
	content := renderWebhookContent(data)
	if isFeishuWebhookURL(webhookURL) {
		text := strings.TrimSpace(data.Title)
		if content != "" {
			if text != "" {
				text += "\n"
			}
			text += content
		}
		payload := feishuWebhookPayload{
			MsgType: "text",
			Content: feishuWebhookContent{Text: text},
		}
		if secret != "" {
			payload.Timestamp = strconv.FormatInt(timestamp, 10)
			payload.Sign = generateFeishuSignature(timestamp, secret)
		}
		payloadBytes, err := common.Marshal(payload)
		return payloadBytes, true, err
	}

	payload := WebhookPayload{
		Type:      data.Type,
		Title:     data.Title,
		Content:   content,
		Values:    data.Values,
		Timestamp: timestamp,
	}
	payloadBytes, err := common.Marshal(payload)
	return payloadBytes, false, err
}

func validateFeishuWebhookResponse(resp *http.Response) error {
	body, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return fmt.Errorf("failed to read Feishu webhook response: %v", err)
	}
	var result feishuWebhookResponse
	if err = common.Unmarshal(body, &result); err != nil {
		return fmt.Errorf("failed to decode Feishu webhook response: %v", err)
	}
	if result.Code == nil && result.StatusCode == nil {
		return fmt.Errorf("Feishu webhook response is missing a result code")
	}
	if result.Code != nil && *result.Code != 0 {
		return fmt.Errorf("Feishu webhook rejected request: code=%d", *result.Code)
	}
	if result.StatusCode != nil && *result.StatusCode != 0 {
		return fmt.Errorf("Feishu webhook rejected request: code=%d", *result.StatusCode)
	}
	return nil
}

func sendWebhookRequest(webhookURL string, secret string, payloadBytes []byte, isFeishu bool) error {
	var req *http.Request
	var resp *http.Response
	var err error

	if system_setting.EnableWorker() {
		workerReq := &WorkerRequest{
			URL:    webhookURL,
			Key:    system_setting.WorkerValidKey,
			Method: http.MethodPost,
			Headers: map[string]string{
				"Content-Type": "application/json",
			},
			Body: payloadBytes,
		}
		if secret != "" && !isFeishu {
			signature := generateSignature(secret, payloadBytes)
			workerReq.Headers["X-Webhook-Signature"] = signature
			workerReq.Headers["Authorization"] = "Bearer " + secret
		}
		resp, err = DoWorkerRequest(workerReq)
		if err != nil {
			return fmt.Errorf("failed to send webhook request through worker: %v", err)
		}
	} else {
		if err = ValidateSSRFProtectedFetchURL(webhookURL); err != nil {
			return fmt.Errorf("request reject: %v", err)
		}
		req, err = http.NewRequest(http.MethodPost, webhookURL, bytes.NewBuffer(payloadBytes))
		if err != nil {
			return fmt.Errorf("failed to create webhook request: %v", err)
		}
		req.Header.Set("Content-Type", "application/json")
		if secret != "" && !isFeishu {
			req.Header.Set("X-Webhook-Signature", generateSignature(secret, payloadBytes))
		}
		resp, err = GetSSRFProtectedHTTPClient().Do(req)
		if err != nil {
			return fmt.Errorf("failed to send webhook request: %v", err)
		}
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("webhook request failed with status code: %d", resp.StatusCode)
	}
	if isFeishu {
		return validateFeishuWebhookResponse(resp)
	}
	return nil
}

// SendWebhookNotify 发送 webhook 通知
func SendWebhookNotify(webhookURL string, secret string, data dto.Notify) error {
	payloadBytes, isFeishu, err := buildWebhookRequestPayload(webhookURL, secret, data, time.Now().Unix())
	if err != nil {
		return fmt.Errorf("failed to marshal webhook payload: %v", err)
	}

	return sendWebhookRequest(webhookURL, secret, payloadBytes, isFeishu)
}

func sendOperationalFeishu(ctx context.Context, webhookURL, secret string, data dto.Notify, severity int) error {
	if !isFeishuWebhookURL(webhookURL) {
		return fmt.Errorf("an official Feishu or Lark bot URL is required")
	}
	card := feishuInteractiveCard{}
	card.Config.WideScreenMode = true
	color := "green"
	if severity == 1 {
		color = "orange"
	}
	if severity == 2 {
		color = "red"
	}
	card.Header = feishuCardHeader{Template: color, Title: feishuCardText{Tag: "plain_text", Content: data.Title}}
	card.Elements = []feishuCardElement{{Tag: "div", Fields: []feishuCardField{{Text: feishuCardText{Tag: "plain_text", Content: data.Content}}}}}
	payload := feishuInteractiveWebhookPayload{MsgType: "interactive", Card: card}
	timestamp := time.Now().Unix()
	if secret != "" {
		payload.Timestamp = strconv.FormatInt(timestamp, 10)
		payload.Sign = generateFeishuSignature(timestamp, secret)
	}
	body, err := common.Marshal(payload)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(ctx, 8*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, webhookURL, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("invalid bot request")
	}
	req.Header.Set("Content-Type", "application/json")
	client := *GetSSRFProtectedHTTPClient()
	client.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	response, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("bot transport failed")
	}
	defer response.Body.Close()
	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return fmt.Errorf("bot HTTP status %d", response.StatusCode)
	}
	return validateFeishuWebhookResponse(response)
}
