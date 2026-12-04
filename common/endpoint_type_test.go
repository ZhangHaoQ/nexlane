package common

import (
	"testing"

	"github.com/QuantumNous/new-api/constant"
	"github.com/stretchr/testify/assert"
)

func TestGetEndpointTypesByChannelTypeListsVideoModelsAsVideo(t *testing.T) {
	t.Parallel()

	video := []constant.EndpointType{constant.EndpointTypeOpenAIVideo}
	cases := []struct {
		name        string
		channelType int
		modelName   string
		want        []constant.EndpointType
	}{
		{"doubao video channel", constant.ChannelTypeDoubaoVideo, "doubao-seedance-2-0-260128", video},
		{"kling channel", constant.ChannelTypeKling, "kling-v2", video},
		{"seedance on volcengine", constant.ChannelTypeVolcEngine, "Doubao-Seedance-2-0-fast-260128", video},
		{"chat model on volcengine", constant.ChannelTypeVolcEngine, "doubao-seed-1-6", []constant.EndpointType{constant.EndpointTypeOpenAI}},
	}
	for _, tc := range cases {
		assert.Equal(t, tc.want, GetEndpointTypesByChannelType(tc.channelType, tc.modelName), tc.name)
	}
}
