package common

import "strings"

// NormalizeProductLanguage preserves explicit supported preferences.
// Missing or unknown preferences default to English.
func NormalizeProductLanguage(value string) string {
	value = strings.ToLower(strings.ReplaceAll(strings.TrimSpace(value), "_", "-"))
	if value == "zhtw" || value == "zh-tw" || value == "zh-hk" || value == "zh-mo" || strings.HasPrefix(value, "zh-hant") {
		return "zhTW"
	}
	if value == "zh" || value == "zhcn" || value == "zh-cn" || value == "zh-sg" || strings.HasPrefix(value, "zh-hans") {
		return "zh"
	}
	base := strings.SplitN(value, "-", 2)[0]
	switch base {
	case "en", "fr", "ru", "ja", "vi":
		return base
	default:
		return "en"
	}
}
