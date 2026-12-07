package tokenhub

import "strings"

// Tencent TokenHub image and video generation, proxied in its native format.
// Docs: https://cloud.tencent.com/document/product/1823/135744 (images) and
// https://cloud.tencent.com/document/product/1823/135738 (videos).

const (
	// RoutePrefix is the client-facing path prefix; it mirrors TokenHub's own.
	RoutePrefix    = "/v1/wand/"
	DefaultBaseURL = "https://tokenhub.tencentmaas.com"
	ChannelName    = "tokenhub"

	// TokensPerQuotaBase is how many upstream tokens the per-call base quota
	// (ModelRatio/2 * QuotaPerUnit) stands for when a model is priced by ratio.
	TokensPerQuotaBase = 250000.0

	defaultVideoSeconds = 5
	maxVideoSeconds     = 60
	maxImageCount       = 10
	fallbackTokens      = 200000
)

// family describes one TokenHub API group: where its tasks are queried and
// where the task ID and status live in its responses.
type family struct {
	queryPrefix   string // "<prefix>/tasks/{id}"; empty for synchronous APIs
	submitIDPaths []string
	statusPaths   []string
	urlPaths      []string
	video         bool
}

func (f family) sync() bool { return f.queryPrefix == "" }

var (
	klingVideo   = family{queryPrefix: "kling", submitIDPaths: []string{"data.id", "data.task_id"}, statusPaths: []string{"data.0.status", "data.status"}, urlPaths: []string{"data.0.outputs.0.url", "data.outputs.0.url"}, video: true}
	klingImage   = family{queryPrefix: "kling-image", submitIDPaths: []string{"data.id", "data.task_id"}, statusPaths: []string{"data.0.status", "data.status", "data.task_status"}, urlPaths: []string{"data.0.outputs.0.url", "data.outputs.0.url", "data.task_result.images.0.url"}}
	viduVideo    = family{queryPrefix: "vidu", submitIDPaths: []string{"task_id"}, statusPaths: []string{"state"}, urlPaths: []string{"creations.0.url"}, video: true}
	viduImage    = family{queryPrefix: "vidu-image", submitIDPaths: []string{"task_id"}, statusPaths: []string{"state"}, urlPaths: []string{"creations.0.url"}}
	minimaxV1    = family{queryPrefix: "minimax-video", submitIDPaths: []string{"task_id"}, statusPaths: []string{"status"}, urlPaths: []string{"content.url"}, video: true}
	minimaxV2    = family{queryPrefix: "minimax-video-v2", submitIDPaths: []string{"task_id"}, statusPaths: []string{"task.status", "status"}, urlPaths: []string{"task.content.url", "content.url"}, video: true}
	pixverse     = family{queryPrefix: "pixverse", submitIDPaths: []string{"Resp.video_id", "Resp.id"}, statusPaths: []string{"Resp.status"}, urlPaths: []string{"Resp.url"}, video: true}
	hunyuanVideo = family{queryPrefix: "hunyuan-video", submitIDPaths: []string{"task_id"}, statusPaths: []string{"status"}, urlPaths: []string{"videos.0.url"}, video: true}
	vegaVideo    = family{queryPrefix: "vega-videos", submitIDPaths: []string{"id"}, statusPaths: []string{"status"}, urlPaths: []string{"content.video_url"}, video: true}
	vegaImage    = family{queryPrefix: "vega-images", submitIDPaths: []string{"task_id"}, statusPaths: []string{"status"}, urlPaths: []string{"data.0.url"}}
	syncImage    = family{}
)

// submitEndpoints maps the path after /v1/wand/ to its API family. Only
// generation endpoints are exposed; auxiliary ones (custom voices, elements)
// are not billed per token and stay out.
var submitEndpoints = map[string]family{
	"kling/text-to-video":               klingVideo,
	"kling/image-to-video":              klingVideo,
	"kling/omni-video":                  klingVideo,
	"kling/motion-control":              klingVideo,
	"kling-image/generation":            klingImage,
	"kling-image/image-generation":      klingImage,
	"kling-image/long-image-generation": klingImage,
	"vidu/text-to-video":                viduVideo,
	"vidu/image-to-video":               viduVideo,
	"vidu/reference-to-video":           viduVideo,
	"vidu/start-end-to-video":           viduVideo,
	"vidu-image/generation":             viduImage,
	"minimax-video/generation":          minimaxV1,
	"minimax-video-v2/generation":       minimaxV2,
	"pixverse/text-to-video":            pixverse,
	"pixverse/image-to-video":           pixverse,
	"pixverse/start-end-to-video":       pixverse,
	"pixverse/reference-to-video":       pixverse,
	"hunyuan-video/generation":          hunyuanVideo,
	"vega-videos/tasks":                 vegaVideo,
	"vega-images/generations":           vegaImage,
	"hunyuan-image/v35-generation":      syncImage,
	"hunyuan-image/v3-generation":       syncImage,
	"si-image/generation":               syncImage,
	"hidream-image/images/generations":  syncImage,
	"hidream-image/images/edits":        syncImage,
	"minimax-image/generation":          syncImage,
	"minimax-image/edits":               syncImage,
}

// queryPrefixes lists every family that has a task query endpoint, longest
// first so "minimax-video-v2" wins over "minimax-video".
var queryPrefixes = []string{
	"minimax-video-v2", "minimax-video", "hunyuan-video", "kling-image", "vidu-image",
	"vega-videos", "vega-images", "pixverse", "kling", "vidu",
}

// ParseQueryPath splits "/v1/wand/<prefix>/tasks/<id>" into prefix and id.
func ParseQueryPath(path string) (prefix string, taskID string, ok bool) {
	rest, found := strings.CutPrefix(path, RoutePrefix)
	if !found {
		return "", "", false
	}
	for _, p := range queryPrefixes {
		if id, found := strings.CutPrefix(rest, p+"/tasks/"); found && id != "" && !strings.Contains(id, "/") {
			return p, id, true
		}
	}
	return "", "", false
}

// Per-unit upstream token costs used only for the pre-charge estimate
// (video: tokens per second at the model's common top resolution; image:
// tokens per image at its largest size). Settlement uses the real count.
var videoTokensPerSecond = map[string]int{
	"kling-video-v4": 150000, "kling-video-v4-flash": 100000, "kling-video-v3": 120000,
	"kling-video-v3-omni": 120000, "kling-video-v3-turbo": 100000, "kling-video-o1": 120000,
	"kling-video-v2.6": 120000, "kling-video-v2.5-turbo": 50000,
	"kling-video-motion-control-v3.0": 120000, "kling-video-motion-control-v2.6": 80000,
	"vidu-video-q4-preview": 75000, "vidu-video-q3-pro": 75000, "vidu-video-q3-turbo": 40625,
	"vidu-video-q3": 46875, "vidu-video-q2": 62500, "vidu-video-q2-pro": 100000, "vidu-video-q2-turbo": 60000,
	"minimax-video-h3": 80000, "minimax-video-h3-highspeed": 40000, "minimax-video-h3-lite": 26000,
	"minimax-video-h3-max": 50000, "minimax-video-v2.3": 58334, "minimax-video-v2.3-fast": 38500,
	"pixverse-video-v6.0-max": 82124, "pixverse-video-v6.0": 67459, "pixverse-video-c1": 70392,
	"pixverse-video-v5.6":      87990,
	"hy-video-v1.5":            30000,
	"wand-vega-video-1.0-lite": 75000,
}

var imageTokensPerImage = map[string]int{
	"hy-image-v3.5-preview": 20000, "hy-image-v3": 20000,
	"wand-vega-image-lite": 18000, "wand-vega-image-flash": 77500, "wand-vega-image-pro": 171000,
	"vidu-image-q2":       93750,
	"seedream-image-v5.5": 28000, "seedream-image-v5.0-pro": 62000, "seedream-image-v5.0-flash": 12000,
	"kling-image-v4": 100000, "kling-image-v4-long": 550000, "kling-image-v3": 20000,
	"kling-image-o1": 20000, "kling-image-v3-omni": 40000,
	"hidream-image-o1-1.5": 60000, "hidream-image-o1-1.5-edit": 75000,
	"minimax-image-h3": 52110, "minimax-image-h3-highspeed": 101460,
}

// ModelList is every model this adaptor serves.
var ModelList = func() []string {
	models := make([]string, 0, len(videoTokensPerSecond)+len(imageTokensPerImage))
	for m := range videoTokensPerSecond {
		models = append(models, m)
	}
	for m := range imageTokensPerImage {
		models = append(models, m)
	}
	return models
}()
