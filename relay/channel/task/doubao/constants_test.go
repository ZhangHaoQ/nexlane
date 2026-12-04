package doubao

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Ratios are relative to the 480p/720p text-or-image price, which is what admins set as ModelRatio.
// Prices follow the Volcengine Ark list price (CNY per million tokens).
func TestGetVideoInputRatioFollowsSeedanceListPrices(t *testing.T) {
	tests := []struct {
		model      string
		resolution string
		hasVideo   bool
		want       float64
	}{
		{model: "doubao-seedance-2-5-260628", resolution: "720p", want: 1},
		{model: "doubao-seedance-2-5-260628", resolution: "720p", hasVideo: true, want: 42.0 / 70},
		{model: "doubao-seedance-2-5-260628", resolution: "1080p", want: 77.0 / 70},
		{model: "doubao-seedance-2-5-260628", resolution: "4K", hasVideo: true, want: 19.0 / 70},
		{model: "doubao-seedance-2-5-flash-261115", resolution: "480p", hasVideo: true, want: 28.0 / 46},
		{model: "doubao-seedance-2-0-mini-260615", resolution: "720p", hasVideo: true, want: 14.0 / 23},
		{model: "doubao-seedance-2-0-260128", resolution: "1080p", hasVideo: true, want: 31.0 / 46},
	}
	for _, tt := range tests {
		t.Run(tt.model+"/"+tt.resolution, func(t *testing.T) {
			ratio, ok := GetVideoInputRatio(tt.model, tt.resolution, tt.hasVideo)
			require.True(t, ok)
			assert.InDelta(t, tt.want, ratio, 1e-9)
		})
	}

	_, ok := GetVideoInputRatio("doubao-seedance-1-0-pro-250528", "1080p", false)
	assert.False(t, ok)
}
