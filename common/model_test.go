package common

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestGenerationModelKind(t *testing.T) {
	cases := []struct {
		model string
		image bool
		video bool
	}{
		{"kling-video-v4", false, true},
		{"kling-image-v3", true, false},
		{"vidu-video-q3-pro", false, true},
		{"vidu-image-q2", true, false},
		{"minimax-video-h3", false, true},
		{"pixverse-video-v6.0", false, true},
		{"wand-vega-video-1.0-lite", false, true},
		{"hy-image-v3.5-preview", true, false},
		{"seedream-image-v5.5", true, false},
		{"doubao-seedance-2-0-260128", false, true},
		{"gpt-image-1", true, false},
		{"deepseek-v4-flash", false, false},
		{"hy4-flash", false, false},
	}
	for _, tc := range cases {
		t.Run(tc.model, func(t *testing.T) {
			assert.Equal(t, tc.image, IsImageGenerationModel(tc.model), "image")
			assert.Equal(t, tc.video, IsVideoGenerationModel(tc.model), "video")
		})
	}
}
