package controller

import (
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestGrowthEndpointRejectsCrossOriginAndUnsafeDimensions(t *testing.T) {
	for _, tc := range []struct {
		name, origin, contentType, body string
		status                          int
	}{
		{"no origin", "", "application/json", "{}", 403},
		{"foreign origin", "https://evil.example", "application/json", "{}", 403},
		{"wrong content type", "https://nexlane.com", "text/plain", "{}", 415},
		{"oversized", "https://nexlane.com", "application/json", strings.Repeat("x", 1025), 413},
		{"sensitive path", "https://nexlane.com", "application/json", `{"event_id":"51d6d309-6536-4c6e-853a-50b6df5f181c","name":"page_view","source":"unattributed","path":"/?email=private@example.com"}`, 400},
	} {
		t.Run(tc.name, func(t *testing.T) {
			router := gin.New()
			router.POST("/api/growth/events", RecordGrowthEvent)
			req := httptest.NewRequest(http.MethodPost, "https://nexlane.com/api/growth/events", strings.NewReader(tc.body))
			req.Header.Set("Origin", tc.origin)
			req.Header.Set("Content-Type", tc.contentType)
			res := httptest.NewRecorder()
			router.ServeHTTP(res, req)
			assert.Equal(t, tc.status, res.Code)
		})
	}
}
