package controller

import (
	"github.com/stretchr/testify/assert"
	"testing"
)

func TestModelSyncRetiredChineseLocalesFetchEnglishMetadata(t *testing.T) {
	t.Setenv("SYNC_UPSTREAM_BASE", "https://example.com/metadata")
	for _, locale := range []string{"", "zh", "zhCN", "zh-CN", "zh-TW", "unsupported"} {
		models, vendors := getUpstreamURLs(locale)
		assert.Equal(t, "https://example.com/metadata/api/i18n/en/newapi/models.json", models, locale)
		assert.Equal(t, "https://example.com/metadata/api/i18n/en/newapi/vendors.json", vendors, locale)
	}
	models, _ := getUpstreamURLs("ja")
	assert.Equal(t, "https://example.com/metadata/api/i18n/ja/newapi/models.json", models)
}
