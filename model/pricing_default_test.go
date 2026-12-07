package model

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestInferDefaultVendor(t *testing.T) {
	cases := []struct {
		model string
		want  string
	}{
		{"o1-mini", "OpenAI"},
		{"gpt-5", "OpenAI"},
		{"kling-image-o1", "Kuaishou"},
		{"kling-video-o1", "Kuaishou"},
		{"hidream-image-o1-1.5", ""},
		{"deepseek/deepseek-v4-pro", "DeepSeek"},
		{"Pro/deepseek-ai/DeepSeek-V3", "DeepSeek"},
		{"meta-llama/Llama-3-70b", "Meta"},
		{"@cf/meta/llama-3", "Cloudflare"},
		{"minimax-image-h3", "MiniMax"},
		{"hy-image-v3.5-preview", "Tencent"},
		{"hy4-flash", "Tencent"},
		{"seedream-image-v5.5", "ByteDance"},
		{"pixverse-video-v6.0", ""},
		{"wand-vega-image-pro", ""},
		{"mimo-v2.6-pro", ""},
	}
	for _, tc := range cases {
		t.Run(tc.model, func(t *testing.T) {
			assert.Equal(t, tc.want, inferDefaultVendor(tc.model))
		})
	}
}
