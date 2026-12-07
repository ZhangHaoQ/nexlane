package tokenhub

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"strings"

	"github.com/QuantumNous/new-api/common"
	taskdto "github.com/QuantumNous/new-api/dto"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/relay/channel"
	taskcommon "github.com/QuantumNous/new-api/relay/channel/task/taskcommon"
	relaycommon "github.com/QuantumNous/new-api/relay/common"
	"github.com/QuantumNous/new-api/service"
	"github.com/gin-gonic/gin"
	"github.com/tidwall/gjson"
)

// TaskAdaptor proxies TokenHub's native image/video APIs. Clients send the
// exact TokenHub request to /v1/wand/...; the response comes back unchanged
// except that the upstream task ID is replaced by the public one. Billing
// pre-charges an estimate and settles on tokenhub_usage.total_tokens.
type TaskAdaptor struct {
	taskcommon.BaseBilling
	apiKey  string
	baseURL string
}

// pollEnvelope wraps a task query response with the action that produced
// it, because ParseTaskResult only receives the body.
type pollEnvelope struct {
	Action string          `json:"tokenhub_action"`
	Sync   bool            `json:"tokenhub_sync,omitempty"`
	Raw    json.RawMessage `json:"raw,omitempty"`
}

func normalizeBaseURL(baseURL string) string {
	if baseURL == "" || strings.Contains(baseURL, "tencentcloudapi.com") {
		return DefaultBaseURL
	}
	return strings.TrimRight(baseURL, "/")
}

func (a *TaskAdaptor) Init(info *relaycommon.RelayInfo) {
	a.baseURL = normalizeBaseURL(info.ChannelBaseUrl)
	a.apiKey = info.ApiKey
}

func (a *TaskAdaptor) ValidateRequestAndSetAction(c *gin.Context, info *relaycommon.RelayInfo) *taskdto.TaskError {
	action, ok := strings.CutPrefix(c.Request.URL.Path, RoutePrefix)
	if !ok {
		return service.TaskErrorWrapperLocal(fmt.Errorf("this channel only serves %s* endpoints", RoutePrefix), "invalid_request", http.StatusBadRequest)
	}
	if _, known := submitEndpoints[action]; !known {
		return service.TaskErrorWrapperLocal(fmt.Errorf("unsupported TokenHub endpoint: %s", action), "invalid_request", http.StatusNotFound)
	}
	if strings.Contains(info.ApiKey, "|") {
		return service.TaskErrorWrapperLocal(fmt.Errorf("image and video generation needs a TokenHub API key on this channel"), "invalid_channel_key", http.StatusBadRequest)
	}
	body, err := requestBytes(c)
	if err != nil {
		return service.TaskErrorWrapperLocal(err, "read_request_body_failed", http.StatusBadRequest)
	}
	if !gjson.ValidBytes(body) || gjson.GetBytes(body, "model").String() == "" {
		return service.TaskErrorWrapperLocal(fmt.Errorf("request body must be JSON with a model field"), "invalid_request", http.StatusBadRequest)
	}
	info.Action = action
	return nil
}

func requestBytes(c *gin.Context) ([]byte, error) {
	storage, err := common.GetBodyStorage(c)
	if err != nil {
		return nil, err
	}
	return storage.Bytes()
}

// EstimateTokens is the pre-charge estimate for one request, in upstream
// tokens: seconds × per-second cost for video, images × per-image cost.
func EstimateTokens(modelName string, body []byte) int {
	if perSecond, ok := videoTokensPerSecond[modelName]; ok {
		seconds := firstPositive(body, "duration", "settings.duration", "options.duration")
		if seconds <= 0 {
			seconds = defaultVideoSeconds
		}
		return perSecond * int(math.Min(seconds, maxVideoSeconds))
	}
	if perImage, ok := imageTokensPerImage[modelName]; ok {
		count := firstPositive(body, "n", "settings.n", "image_num")
		if count <= 0 {
			count = 1
		}
		return perImage * int(math.Min(count, maxImageCount))
	}
	return fallbackTokens
}

// firstPositive reads the first positive number among the paths; strings
// such as "10" count too, since several TokenHub APIs take them.
func firstPositive(body []byte, paths ...string) float64 {
	for _, p := range paths {
		v := gjson.GetBytes(body, p)
		if f := v.Float(); v.Exists() && f > 0 && !math.IsInf(f, 0) {
			return math.Ceil(f)
		}
	}
	return 0
}

func (a *TaskAdaptor) EstimateBilling(c *gin.Context, info *relaycommon.RelayInfo) map[string]float64 {
	body, err := requestBytes(c)
	if err != nil {
		return nil
	}
	return map[string]float64{"tokens": float64(EstimateTokens(info.UpstreamModelName, body)) / TokensPerQuotaBase}
}

// AdjustBillingOnSubmit settles synchronous APIs at once: their response
// already carries the token count.
func (a *TaskAdaptor) AdjustBillingOnSubmit(info *relaycommon.RelayInfo, taskData []byte) map[string]float64 {
	if fam, ok := submitEndpoints[info.Action]; !ok || !fam.sync() {
		return nil
	}
	tokens := usageTokens(taskData)
	if tokens <= 0 {
		return nil
	}
	return map[string]float64{"tokens": float64(tokens) / TokensPerQuotaBase}
}

// AdjustBillingOnComplete charges the reported tokens at the model ratio and
// group ratio saved at submit. The estimate ratio is deliberately left out.
func (a *TaskAdaptor) AdjustBillingOnComplete(task *model.Task, result *relaycommon.TaskInfo) int {
	bc := task.PrivateData.BillingContext
	if result.TotalTokens <= 0 || bc == nil || bc.ModelRatio <= 0 || bc.GroupRatio < 0 {
		return 0
	}
	quota, _ := common.QuotaFromFloatChecked(float64(result.TotalTokens) * bc.ModelRatio * bc.GroupRatio)
	return quota
}

func usageTokens(body []byte) int {
	for _, p := range []string{"tokenhub_usage.total_tokens", "usage.total_tokens", "raw.tokenhub_usage.total_tokens", "raw.usage.total_tokens"} {
		if v := gjson.GetBytes(body, p); v.Exists() && v.Int() > 0 {
			return int(v.Int())
		}
	}
	return 0
}

func (a *TaskAdaptor) BuildRequestURL(info *relaycommon.RelayInfo) (string, error) {
	return a.baseURL + RoutePrefix + info.Action, nil
}

func (a *TaskAdaptor) BuildRequestHeader(c *gin.Context, req *http.Request, info *relaycommon.RelayInfo) error {
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("Authorization", "Bearer "+a.apiKey)
	return nil
}

func (a *TaskAdaptor) BuildRequestBody(c *gin.Context, info *relaycommon.RelayInfo) (io.Reader, error) {
	body, err := requestBytes(c)
	if err != nil {
		return nil, err
	}
	return bytes.NewReader(body), nil
}

func (a *TaskAdaptor) DoRequest(c *gin.Context, info *relaycommon.RelayInfo, requestBody io.Reader) (*http.Response, error) {
	return channel.DoTaskApiRequest(a, c, info, requestBody)
}

func (a *TaskAdaptor) DoResponse(c *gin.Context, resp *http.Response, info *relaycommon.RelayInfo) (string, []byte, *taskdto.TaskError) {
	body, err := io.ReadAll(resp.Body)
	_ = resp.Body.Close()
	if err != nil {
		return "", nil, service.TaskErrorWrapper(err, "read_response_body_failed", http.StatusInternalServerError)
	}
	fam := submitEndpoints[info.Action]

	if fam.sync() {
		if !hasSyncResult(body) {
			return "", nil, service.TaskErrorWrapper(fmt.Errorf("%s", truncate(body)), "tokenhub_error", http.StatusBadRequest)
		}
		c.Data(http.StatusOK, "application/json", body)
		// Keep the task record small: sync results may carry base64 images.
		record, _ := common.Marshal(map[string]any{
			"tokenhub_sync":  true,
			"tokenhub_usage": map[string]int{"total_tokens": usageTokens(body)},
		})
		return "sync-" + info.PublicTaskID, record, nil
	}

	upstreamID := firstString(body, fam.submitIDPaths...)
	if upstreamID == "" {
		return "", nil, service.TaskErrorWrapper(fmt.Errorf("%s", truncate(body)), "tokenhub_error", http.StatusBadRequest)
	}
	c.Data(http.StatusOK, "application/json", bytes.ReplaceAll(body, []byte(upstreamID), []byte(info.PublicTaskID)))
	return upstreamID, body, nil
}

// hasSyncResult tells a successful synchronous generation from an error
// envelope that came back with HTTP 200.
func hasSyncResult(body []byte) bool {
	for _, p := range []string{"data.0.url", "data.0.b64_json", "choices.0.delta.image.url", "data.image_urls.0", "data.image_base64.0"} {
		if gjson.GetBytes(body, p).Exists() {
			return true
		}
	}
	return usageTokens(body) > 0
}

func firstString(body []byte, paths ...string) string {
	for _, p := range paths {
		if v := gjson.GetBytes(body, p); v.Exists() && v.String() != "" {
			return v.String()
		}
	}
	return ""
}

func truncate(body []byte) string {
	const max = 2000
	if len(body) > max {
		return string(body[:max]) + "..."
	}
	return string(body)
}

// QueryURL is the upstream task query URL for a submit action.
func QueryURL(baseURL, action, upstreamID string) (string, bool) {
	fam, ok := submitEndpoints[action]
	if !ok || fam.sync() {
		return "", false
	}
	return normalizeBaseURL(baseURL) + RoutePrefix + fam.queryPrefix + "/tasks/" + upstreamID, true
}

// QueryPrefixMatches reports whether a client query path family belongs to
// the action the task was submitted with.
func QueryPrefixMatches(action, prefix string) bool {
	fam, ok := submitEndpoints[action]
	return ok && fam.queryPrefix == prefix
}

func (a *TaskAdaptor) FetchTask(baseURL, key string, body map[string]any, proxy string) (*http.Response, error) {
	action, _ := body["action"].(string)
	upstreamID, _ := body["task_id"].(string)
	fam, ok := submitEndpoints[action]
	if !ok {
		return nil, fmt.Errorf("unknown TokenHub action %q", action)
	}
	if fam.sync() {
		envelope, _ := common.Marshal(pollEnvelope{Action: action, Sync: true})
		return &http.Response{StatusCode: http.StatusOK, Body: io.NopCloser(bytes.NewReader(envelope))}, nil
	}
	uri, _ := QueryURL(baseURL, action, upstreamID)
	resp, err := doQuery(uri, key, proxy)
	if err != nil {
		return nil, err
	}
	raw, err := io.ReadAll(resp.Body)
	_ = resp.Body.Close()
	if err != nil {
		return nil, err
	}
	envelope, err := common.Marshal(pollEnvelope{Action: action, Raw: rawJSON(raw)})
	if err != nil {
		return nil, err
	}
	return &http.Response{StatusCode: resp.StatusCode, Header: resp.Header, Body: io.NopCloser(bytes.NewReader(envelope))}, nil
}

// rawJSON keeps a non-JSON upstream body (an HTML error page, say) valid
// inside the envelope.
func rawJSON(raw []byte) []byte {
	if gjson.ValidBytes(raw) {
		return raw
	}
	quoted, _ := common.Marshal(truncate(raw))
	return quoted
}

// doQuery performs one live task query request.
func doQuery(uri, key, proxy string) (*http.Response, error) {
	req, err := http.NewRequest(http.MethodGet, uri, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("Authorization", "Bearer "+key)
	client, err := service.GetHttpClientWithProxy(proxy)
	if err != nil {
		return nil, fmt.Errorf("new proxy http client failed: %w", err)
	}
	return client.Do(req)
}

// QueryTask queries one task live and returns the upstream status and body.
func QueryTask(baseURL, key, proxy, action, upstreamID string) (int, []byte, error) {
	uri, ok := QueryURL(baseURL, action, upstreamID)
	if !ok {
		return 0, nil, fmt.Errorf("action %q has no task query", action)
	}
	resp, err := doQuery(uri, key, proxy)
	if err != nil {
		return 0, nil, err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	return resp.StatusCode, body, err
}

func (a *TaskAdaptor) ParseTaskResult(respBody []byte) (*relaycommon.TaskInfo, error) {
	var env pollEnvelope
	if err := common.Unmarshal(respBody, &env); err != nil {
		return nil, err
	}
	if env.Sync {
		return &relaycommon.TaskInfo{Status: model.TaskStatusSuccess, Progress: "100%"}, nil
	}
	fam, ok := submitEndpoints[env.Action]
	if !ok {
		return nil, fmt.Errorf("unknown TokenHub action %q", env.Action)
	}
	return ParseQueryResult(fam, env.Raw), nil
}

// ParseQueryResult maps a family's task query body onto TaskInfo.
func ParseQueryResult(fam family, raw []byte) *relaycommon.TaskInfo {
	info := &relaycommon.TaskInfo{TotalTokens: usageTokens(raw)}
	status := gjson.Result{}
	for _, p := range fam.statusPaths {
		if v := gjson.GetBytes(raw, p); v.Exists() {
			status = v
			break
		}
	}
	switch normalizeStatus(status) {
	case model.TaskStatusSuccess:
		info.Status = model.TaskStatusSuccess
		info.Progress = "100%"
		info.Url = firstString(raw, fam.urlPaths...)
	case model.TaskStatusFailure:
		info.Status = model.TaskStatusFailure
		info.Progress = "100%"
		info.Reason = firstString(raw, "error.message", "task.error.message", "data.0.message", "data.task_status_msg", "base_resp.status_msg", "ErrMsg", "err_code", "message")
		if info.Reason == "" {
			info.Reason = "task failed"
		}
	case model.TaskStatusInProgress:
		info.Status = model.TaskStatusInProgress
		info.Progress = "50%"
	case model.TaskStatusQueued:
		info.Status = model.TaskStatusQueued
		info.Progress = "20%"
	default:
		// No status: a request-level error (bad ID, auth). Leave Status empty so
		// the poller applies its generic error handling and retries.
	}
	return info
}

func normalizeStatus(v gjson.Result) string {
	if v.Type == gjson.Number {
		switch v.Int() {
		case 1:
			return model.TaskStatusSuccess
		case 5:
			return model.TaskStatusInProgress
		case 6, 7, 8:
			return model.TaskStatusFailure
		}
		return ""
	}
	switch strings.ToLower(v.String()) {
	case "success", "succeeded", "succeed", "completed", "complete", "done":
		return model.TaskStatusSuccess
	case "fail", "failed", "failure", "cancelled", "canceled", "deleted", "expired":
		return model.TaskStatusFailure
	case "processing", "running", "in_progress", "generating":
		return model.TaskStatusInProgress
	case "created", "submitted", "queued", "queueing", "pending", "preparing", "waiting":
		return model.TaskStatusQueued
	}
	return ""
}

func (a *TaskAdaptor) GetModelList() []string { return ModelList }

func (a *TaskAdaptor) GetChannelName() string { return ChannelName }
