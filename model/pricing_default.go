package model

import (
	"strings"
)

// defaultVendorRules infers a vendor from a model name. A pattern matches
// only at the start of a name segment (the whole name or a part after "/"),
// so short patterns such as "o1" or "yi" cannot claim a name that merely
// contains them, like "kling-image-o1". Rules are checked in order.
var defaultVendorRules = []struct {
	pattern string
	vendor  string
}{
	{"gpt", "OpenAI"},
	{"dall-e", "OpenAI"},
	{"whisper", "OpenAI"},
	{"o1", "OpenAI"},
	{"o3", "OpenAI"},
	{"claude", "Anthropic"},
	{"gemini", "Google"},
	{"moonshot", "Moonshot"},
	{"kimi", "Moonshot"},
	{"chatglm", "Zhipu"},
	{"glm-", "Zhipu"},
	{"qwen", "Alibaba"},
	{"deepseek", "DeepSeek"},
	{"abab", "MiniMax"},
	{"minimax", "MiniMax"},
	{"ernie", "Baidu"},
	{"spark", "iFlytek"},
	{"hunyuan", "Tencent"},
	{"hy-", "Tencent"},
	{"hy3", "Tencent"},
	{"hy4", "Tencent"},
	{"command", "Cohere"},
	{"@cf/", "Cloudflare"},
	{"360", "360"},
	{"yi", "01.AI"},
	{"jina", "Jina"},
	{"mistral", "Mistral"},
	{"grok", "xAI"},
	{"llama", "Meta"},
	{"doubao", "ByteDance"},
	{"seedream", "ByteDance"},
	{"seedance", "ByteDance"},
	{"kling", "Kuaishou"},
	{"jimeng", "Jimeng"},
	{"vidu", "Vidu"},
}

// inferDefaultVendor returns the vendor name for a model, or "" if none fits.
func inferDefaultVendor(modelName string) string {
	name := strings.ToLower(modelName)
	for _, rule := range defaultVendorRules {
		if strings.HasPrefix(name, rule.pattern) {
			return rule.vendor
		}
		for _, segment := range strings.Split(name, "/")[1:] {
			if strings.HasPrefix(segment, rule.pattern) {
				return rule.vendor
			}
		}
	}
	return ""
}

// 供应商默认图标映射
var defaultVendorIcons = map[string]string{
	"OpenAI":     "OpenAI",
	"Anthropic":  "Claude.Color",
	"Google":     "Gemini.Color",
	"Moonshot":   "Moonshot",
	"Zhipu":      "Zhipu.Color",
	"Alibaba":    "Qwen.Color",
	"DeepSeek":   "DeepSeek.Color",
	"MiniMax":    "Minimax.Color",
	"Baidu":      "Wenxin.Color",
	"iFlytek":    "Spark.Color",
	"Tencent":    "Hunyuan.Color",
	"Cohere":     "Cohere.Color",
	"Cloudflare": "Cloudflare.Color",
	"360":        "Ai360.Color",
	"01.AI":      "Yi.Color",
	"Jina":       "Jina",
	"Mistral":    "Mistral.Color",
	"xAI":        "XAI",
	"Meta":       "Ollama",
	"ByteDance":  "Doubao.Color",
	"Kuaishou":   "Kling.Color",
	"Jimeng":     "Jimeng.Color",
	"Vidu":       "Vidu",
	"Microsoft":  "AzureAI",
	"Azure":      "AzureAI",
}

// initDefaultVendorMapping 简化的默认供应商映射
func initDefaultVendorMapping(metaMap map[string]*Model, vendorMap map[int]*Vendor, enableAbilities []AbilityWithChannel) {
	for _, ability := range enableAbilities {
		modelName := ability.Model
		if _, exists := metaMap[modelName]; exists {
			continue
		}

		// 匹配供应商
		vendorID := 0
		if vendorName := inferDefaultVendor(modelName); vendorName != "" {
			vendorID = getOrCreateVendor(vendorName, vendorMap)
		}

		// 创建模型元数据
		metaMap[modelName] = &Model{
			ModelName: modelName,
			VendorID:  vendorID,
			Status:    1,
			NameRule:  NameRuleExact,
		}
	}
}

// 查找或创建供应商
func getOrCreateVendor(vendorName string, vendorMap map[int]*Vendor) int {
	// 查找现有供应商
	for id, vendor := range vendorMap {
		if vendor.Name == vendorName {
			return id
		}
	}

	// 创建新供应商
	newVendor := &Vendor{
		Name:   vendorName,
		Status: 1,
		Icon:   getDefaultVendorIcon(vendorName),
	}

	if err := newVendor.Insert(); err != nil {
		return 0
	}

	vendorMap[newVendor.Id] = newVendor
	return newVendor.Id
}

// 获取供应商默认图标
func getDefaultVendorIcon(vendorName string) string {
	if icon, exists := defaultVendorIcons[vendorName]; exists {
		return icon
	}
	return ""
}
