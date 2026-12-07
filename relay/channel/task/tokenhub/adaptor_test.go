package tokenhub

import (
	"bytes"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/QuantumNous/new-api/model"
	relaycommon "github.com/QuantumNous/new-api/relay/common"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestEstimateTokensBoundsUserQuantities(t *testing.T) {
	cases := []struct {
		name  string
		model string
		body  string
		want  int
	}{
		{"video default duration", "kling-video-v4", `{"model":"kling-video-v4"}`, 150000 * 5},
		{"video settings duration", "kling-video-v4", `{"settings":{"duration":10}}`, 150000 * 10},
		{"video string duration", "vidu-video-q3-turbo", `{"duration":"8"}`, 40625 * 8},
		{"video duration clamped", "hy-video-v1.5", `{"duration":1e12}`, 30000 * maxVideoSeconds},
		{"negative duration ignored", "hy-video-v1.5", `{"duration":-30}`, 30000 * 5},
		{"image count", "kling-image-v3", `{"n":4}`, 20000 * 4},
		{"image count clamped", "kling-image-v3", `{"n":18446744073686646784}`, 20000 * maxImageCount},
		{"unknown model", "something-new", `{}`, fallbackTokens},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			assert.Equal(t, tc.want, EstimateTokens(tc.model, []byte(tc.body)))
		})
	}
}

func TestParseQueryPath(t *testing.T) {
	prefix, id, ok := ParseQueryPath("/v1/wand/minimax-video-v2/tasks/task_abc")
	require.True(t, ok)
	assert.Equal(t, "minimax-video-v2", prefix)
	assert.Equal(t, "task_abc", id)

	prefix, _, ok = ParseQueryPath("/v1/wand/kling/tasks/task_abc")
	require.True(t, ok)
	assert.Equal(t, "kling", prefix)

	_, _, ok = ParseQueryPath("/v1/wand/kling/tasks/a/b")
	assert.False(t, ok)
	_, _, ok = ParseQueryPath("/v1/wand/kling/text-to-video")
	assert.False(t, ok)
}

func TestParseQueryResultPerFamily(t *testing.T) {
	cases := []struct {
		name   string
		fam    family
		body   string
		status string
		url    string
		tokens int
	}{
		{"kling video success", klingVideo, `{"code":0,"data":[{"id":"x","status":"succeeded","outputs":[{"url":"https://v/1.mp4"}]}],"tokenhub_usage":{"total_tokens":600000}}`, model.TaskStatusSuccess, "https://v/1.mp4", 600000},
		{"kling image v3 succeed", klingImage, `{"code":0,"data":{"task_status":"succeed","task_result":{"images":[{"url":"https://i/1.png"}]}},"tokenhub_usage":{"total_tokens":40000}}`, model.TaskStatusSuccess, "https://i/1.png", 40000},
		{"vidu processing", viduVideo, `{"state":"processing"}`, model.TaskStatusInProgress, "", 0},
		{"minimax v1 success", minimaxV1, `{"status":"Success","content":{"url":"https://v/2.mp4"},"tokenhub_usage":{"total_tokens":102655}}`, model.TaskStatusSuccess, "https://v/2.mp4", 102655},
		{"minimax v2 failed", minimaxV2, `{"task":{"status":"failed","error":{"message":"policy"}}}`, model.TaskStatusFailure, "", 0},
		{"pixverse numeric success", pixverse, `{"ErrCode":0,"Resp":{"status":1,"url":"https://v/3.mp4"},"tokenhub_usage":{"total_tokens":102655}}`, model.TaskStatusSuccess, "https://v/3.mp4", 102655},
		{"pixverse moderation", pixverse, `{"ErrCode":0,"Resp":{"status":7}}`, model.TaskStatusFailure, "", 0},
		{"hunyuan queued", hunyuanVideo, `{"status":"queued"}`, model.TaskStatusQueued, "", 0},
		{"vega image usage", vegaImage, `{"status":"completed","data":[{"url":"https://i/2.png"}],"usage":{"total_tokens":16200}}`, model.TaskStatusSuccess, "https://i/2.png", 16200},
		{"request error has no status", klingVideo, `{"code":1203,"message":"not exist"}`, "", "", 0},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			info := ParseQueryResult(tc.fam, []byte(tc.body))
			assert.Equal(t, tc.status, info.Status)
			assert.Equal(t, tc.url, info.Url)
			assert.Equal(t, tc.tokens, info.TotalTokens)
		})
	}
}

func TestPollRoundTripThroughEnvelope(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		assert.Equal(t, "/v1/wand/vidu/tasks/up-1", r.URL.Path)
		assert.Equal(t, "Bearer sk-test", r.Header.Get("Authorization"))
		_, _ = w.Write([]byte(`{"task_id":"up-1","state":"success","creations":[{"url":"https://v/4.mp4"}],"tokenhub_usage":{"total_tokens":203125}}`))
	}))
	defer upstream.Close()

	a := &TaskAdaptor{}
	resp, err := a.FetchTask(upstream.URL, "sk-test", map[string]any{"task_id": "up-1", "action": "vidu/text-to-video"}, "")
	require.NoError(t, err)
	body, err := io.ReadAll(resp.Body)
	require.NoError(t, err)
	info, err := a.ParseTaskResult(body)
	require.NoError(t, err)
	assert.Equal(t, model.TaskStatusSuccess, info.Status)
	assert.Equal(t, "https://v/4.mp4", info.Url)
	assert.Equal(t, 203125, info.TotalTokens)
}

func TestSyncTasksFinishWithoutUpstreamQuery(t *testing.T) {
	a := &TaskAdaptor{}
	resp, err := a.FetchTask("http://127.0.0.1:1", "k", map[string]any{"task_id": "sync-x", "action": "minimax-image/generation"}, "")
	require.NoError(t, err)
	body, _ := io.ReadAll(resp.Body)
	info, err := a.ParseTaskResult(body)
	require.NoError(t, err)
	assert.Equal(t, model.TaskStatusSuccess, info.Status)
	assert.Zero(t, info.TotalTokens, "sync tasks are settled at submit")
}

func TestAdjustBillingOnCompleteUsesRealTokensOnly(t *testing.T) {
	a := &TaskAdaptor{}
	task := &model.Task{}
	task.PrivateData.BillingContext = &model.TaskBillingContext{
		ModelRatio:  5,
		GroupRatio:  0.8,
		OtherRatios: map[string]float64{"tokens": 3},
	}
	// 600000 tokens × ¥10/M = ¥6 = 3,000,000 quota at ratio 5, then × 0.8.
	assert.Equal(t, 2400000, a.AdjustBillingOnComplete(task, &relaycommon.TaskInfo{TotalTokens: 600000}))
	assert.Zero(t, a.AdjustBillingOnComplete(task, &relaycommon.TaskInfo{}))
}

func newTestContext(path, body string) (*gin.Context, *httptest.ResponseRecorder) {
	gin.SetMode(gin.TestMode)
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)
	c.Request = httptest.NewRequest(http.MethodPost, path, bytes.NewBufferString(body))
	return c, w
}

func TestDoResponseSwapsUpstreamTaskID(t *testing.T) {
	c, w := newTestContext("/v1/wand/kling/text-to-video", `{}`)
	info := &relaycommon.RelayInfo{TaskRelayInfo: &relaycommon.TaskRelayInfo{PublicTaskID: "task_public"}}
	info.Action = "kling/text-to-video"
	resp := &http.Response{Body: io.NopCloser(bytes.NewBufferString(`{"code":0,"data":{"id":"251-WandVideo-up","status":"submitted"}}`))}

	upstreamID, _, taskErr := (&TaskAdaptor{}).DoResponse(c, resp, info)
	require.Nil(t, taskErr)
	assert.Equal(t, "251-WandVideo-up", upstreamID)
	assert.JSONEq(t, `{"code":0,"data":{"id":"task_public","status":"submitted"}}`, w.Body.String())
}

func TestDoResponseRejectsEnvelopeWithoutTaskID(t *testing.T) {
	c, _ := newTestContext("/v1/wand/pixverse/text-to-video", `{}`)
	info := &relaycommon.RelayInfo{TaskRelayInfo: &relaycommon.TaskRelayInfo{PublicTaskID: "task_public"}}
	info.Action = "pixverse/text-to-video"
	resp := &http.Response{Body: io.NopCloser(bytes.NewBufferString(`{"ErrCode":400,"ErrMsg":"bad prompt"}`))}

	_, _, taskErr := (&TaskAdaptor{}).DoResponse(c, resp, info)
	require.NotNil(t, taskErr, "a submit without a task ID must fail so the pre-charge is refunded")
}

func TestSyncImageSettlesOnSubmit(t *testing.T) {
	c, w := newTestContext("/v1/wand/minimax-image/generation", `{}`)
	info := &relaycommon.RelayInfo{TaskRelayInfo: &relaycommon.TaskRelayInfo{PublicTaskID: "task_public"}}
	info.Action = "minimax-image/generation"
	upstream := `{"data":[{"url":"https://i/3.png"}],"tokenhub_usage":{"total_tokens":44547}}`
	resp := &http.Response{Body: io.NopCloser(bytes.NewBufferString(upstream))}

	a := &TaskAdaptor{}
	upstreamID, record, taskErr := a.DoResponse(c, resp, info)
	require.Nil(t, taskErr)
	assert.Equal(t, "sync-task_public", upstreamID)
	assert.JSONEq(t, upstream, w.Body.String())
	assert.Equal(t, map[string]float64{"tokens": 44547 / TokensPerQuotaBase}, a.AdjustBillingOnSubmit(info, record))
}
