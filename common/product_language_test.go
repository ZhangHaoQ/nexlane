package common

import (
	"github.com/stretchr/testify/assert"
	"testing"
)

func TestNormalizeProductLanguage(t *testing.T) {
	for _, value := range []string{"", "unsupported"} {
		assert.Equal(t, "en", NormalizeProductLanguage(value), value)
	}
	assert.Equal(t, "zh", NormalizeProductLanguage("zh-CN"))
	assert.Equal(t, "zh", NormalizeProductLanguage("zhCN"))
	assert.Equal(t, "zhTW", NormalizeProductLanguage("zh-Hant-HK"))
	assert.Equal(t, "zhTW", NormalizeProductLanguage("zhTW"))
	assert.Equal(t, "fr", NormalizeProductLanguage("fr-FR"))
	assert.Equal(t, "ja", NormalizeProductLanguage("ja-JP"))
}
