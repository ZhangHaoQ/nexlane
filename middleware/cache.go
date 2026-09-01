package middleware

import (
	"regexp"

	"github.com/gin-gonic/gin"
)

const (
	noCacheControl        = "no-cache"
	defaultCacheControl   = "max-age=604800"
	immutableCacheControl = "public, max-age=31536000, immutable"
)

var fingerprintedStaticAsset = regexp.MustCompile(
	`^/static/(?:css|font|image|js|media)/.+\.[0-9a-f]{10}\.[^/]+$`,
)

func cacheControlForPath(path string) string {
	if path == "/" {
		return noCacheControl
	}
	if fingerprintedStaticAsset.MatchString(path) {
		return immutableCacheControl
	}
	return defaultCacheControl
}

func Cache() func(c *gin.Context) {
	return func(c *gin.Context) {
		c.Header("Cache-Control", cacheControlForPath(c.Request.URL.Path))
		c.Header("Cache-Version", "b688f2fb5be447c25e5aa3bd063087a83db32a288bf6a4f35f2d8db310e40b14")
		c.Next()
	}
}
