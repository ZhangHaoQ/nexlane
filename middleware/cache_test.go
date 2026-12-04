package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
)

func TestCacheControlForPath(t *testing.T) {
	t.Parallel()

	tests := []struct {
		path     string
		expected string
	}{
		{path: "/", expected: noCacheControl},
		{path: "/static/js/index.84c204693a.js", expected: immutableCacheControl},
		{path: "/static/css/index.42db43f0c6.css", expected: immutableCacheControl},
		{path: "/static/font/public-sans.035c7fe496.woff2", expected: immutableCacheControl},
		{path: "/static/image/hero.1234567890.png", expected: immutableCacheControl},
		{path: "/static/js/index.deadbeef.js", expected: defaultCacheControl},
		{path: "/favicon.ico", expected: defaultCacheControl},
		{path: "/nexlane-social-card.png", expected: defaultCacheControl},
		{path: "/robots.txt", expected: defaultCacheControl},
	}

	for _, test := range tests {
		test := test
		t.Run(test.path, func(t *testing.T) {
			t.Parallel()
			assert.Equal(t, test.expected, cacheControlForPath(test.path))
		})
	}
}

func TestCacheUsesURLPathAndPreservesQuerySafety(t *testing.T) {
	gin.SetMode(gin.TestMode)

	router := gin.New()
	router.Use(Cache())
	router.GET("/", func(c *gin.Context) { c.Status(http.StatusOK) })
	router.GET("/static/js/index.84c204693a.js", func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	rootRecorder := httptest.NewRecorder()
	rootRequest := httptest.NewRequest(http.MethodGet, "/?utm_source=test", nil)
	router.ServeHTTP(rootRecorder, rootRequest)
	assert.Equal(t, noCacheControl, rootRecorder.Header().Get("Cache-Control"))

	assetRecorder := httptest.NewRecorder()
	assetRequest := httptest.NewRequest(
		http.MethodGet,
		"/static/js/index.84c204693a.js?cache-bust=ignored",
		nil,
	)
	router.ServeHTTP(assetRecorder, assetRequest)
	assert.Equal(
		t,
		immutableCacheControl,
		assetRecorder.Header().Get("Cache-Control"),
	)
}
