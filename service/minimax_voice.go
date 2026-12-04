package service

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"strings"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
)

// MiniMaxVoiceUpstream is the MiniMax account a voice is cloned on or deleted from.
type MiniMaxVoiceUpstream struct {
	Client  *http.Client
	BaseURL string
	Key     string
}

type miniMaxBaseResp struct {
	StatusCode int64  `json:"status_code"`
	StatusMsg  string `json:"status_msg"`
}

// CloneMiniMaxVoice uploads the sample audio and clones it under voiceID.
// https://platform.minimaxi.com/docs/api-reference/voice-cloning-clone
func CloneMiniMaxVoice(ctx context.Context, upstream MiniMaxVoiceUpstream, audio io.Reader, filename string, voiceID string) error {
	var form bytes.Buffer
	writer := multipart.NewWriter(&form)
	if err := writer.WriteField("purpose", "voice_clone"); err != nil {
		return err
	}
	part, err := writer.CreateFormFile("file", filename)
	if err != nil {
		return err
	}
	if _, err = io.Copy(part, audio); err != nil {
		return err
	}
	if err = writer.Close(); err != nil {
		return err
	}

	var uploadResp struct {
		File struct {
			FileID int64 `json:"file_id"`
		} `json:"file"`
		BaseResp miniMaxBaseResp `json:"base_resp"`
	}
	if err = callMiniMax(ctx, upstream, "/v1/files/upload", writer.FormDataContentType(), &form, &uploadResp, &uploadResp.BaseResp); err != nil {
		return err
	}
	if uploadResp.File.FileID == 0 {
		return fmt.Errorf("minimax file upload returned no file_id")
	}

	cloneBody, err := common.Marshal(map[string]any{
		"file_id":  uploadResp.File.FileID,
		"voice_id": voiceID,
	})
	if err != nil {
		return err
	}
	var cloneResp struct {
		BaseResp miniMaxBaseResp `json:"base_resp"`
	}
	return callMiniMax(ctx, upstream, "/v1/voice_clone", "application/json", bytes.NewReader(cloneBody), &cloneResp, &cloneResp.BaseResp)
}

// DeleteMiniMaxVoice removes a cloned voice from the MiniMax account.
func DeleteMiniMaxVoice(ctx context.Context, upstream MiniMaxVoiceUpstream, voiceID string) error {
	body, err := common.Marshal(map[string]string{
		"voice_type": "voice_cloning",
		"voice_id":   voiceID,
	})
	if err != nil {
		return err
	}
	var resp struct {
		BaseResp miniMaxBaseResp `json:"base_resp"`
	}
	return callMiniMax(ctx, upstream, "/v1/delete_voice", "application/json", bytes.NewReader(body), &resp, &resp.BaseResp)
}

func callMiniMax(ctx context.Context, upstream MiniMaxVoiceUpstream, path string, contentType string, body io.Reader, out any, baseResp *miniMaxBaseResp) error {
	baseURL := strings.TrimRight(upstream.BaseURL, "/")
	if baseURL == "" {
		baseURL = constant.ChannelBaseURLs[constant.ChannelTypeMiniMax]
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, baseURL+path, body)
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", contentType)
	req.Header.Set("Authorization", "Bearer "+upstream.Key)
	resp, err := upstream.Client.Do(req)
	if err != nil {
		return fmt.Errorf("minimax %s request failed: %w", path, err)
	}
	defer resp.Body.Close()
	respBody, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return fmt.Errorf("minimax %s read failed: %w", path, err)
	}
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("minimax %s returned HTTP %d", path, resp.StatusCode)
	}
	if err = common.Unmarshal(respBody, out); err != nil {
		return fmt.Errorf("minimax %s returned invalid JSON: %w", path, err)
	}
	if baseResp.StatusCode != 0 {
		return fmt.Errorf("minimax %s error %d: %s", path, baseResp.StatusCode, baseResp.StatusMsg)
	}
	return nil
}
