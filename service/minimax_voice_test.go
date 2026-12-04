package service

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestCloneMiniMaxVoiceUploadsSampleThenClonesIt(t *testing.T) {
	tests := []struct {
		name         string
		cloneResp    string
		wantErr      string
		wantRequests []string
	}{
		{
			name:         "success",
			cloneResp:    `{"base_resp":{"status_code":0,"status_msg":"success"}}`,
			wantRequests: []string{"/v1/files/upload", "/v1/voice_clone"},
		},
		{
			name:         "upstream rejection is an error",
			cloneResp:    `{"base_resp":{"status_code":2038,"status_msg":"voice clone permission denied"}}`,
			wantErr:      "2038",
			wantRequests: []string{"/v1/files/upload", "/v1/voice_clone"},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var requests []string
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				requests = append(requests, r.URL.Path)
				assert.Equal(t, "Bearer test-key", r.Header.Get("Authorization"))
				switch r.URL.Path {
				case "/v1/files/upload":
					assert.Equal(t, "voice_clone", r.FormValue("purpose"))
					file, header, err := r.FormFile("file")
					require.NoError(t, err)
					sample, err := io.ReadAll(file)
					require.NoError(t, err)
					assert.Equal(t, "sample.mp3", header.Filename)
					assert.Equal(t, "audio-bytes", string(sample))
					_, _ = io.WriteString(w, `{"file":{"file_id":424242},"base_resp":{"status_code":0}}`)
				case "/v1/voice_clone":
					var body map[string]any
					require.NoError(t, common.DecodeJson(r.Body, &body))
					assert.Equal(t, float64(424242), body["file_id"])
					assert.Equal(t, "voiceabc12345", body["voice_id"])
					_, _ = io.WriteString(w, tt.cloneResp)
				default:
					http.NotFound(w, r)
				}
			}))
			defer server.Close()

			upstream := MiniMaxVoiceUpstream{Client: server.Client(), BaseURL: server.URL + "/", Key: "test-key"}
			err := CloneMiniMaxVoice(context.Background(), upstream, strings.NewReader("audio-bytes"), "sample.mp3", "voiceabc12345")

			assert.Equal(t, tt.wantRequests, requests)
			if tt.wantErr != "" {
				require.Error(t, err)
				assert.Contains(t, err.Error(), tt.wantErr)
				return
			}
			require.NoError(t, err)
		})
	}
}
