package router

import (
	"encoding/json"
	"encoding/xml"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strconv"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/middleware"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestSEOSocialImageMetadataMatchesPhysicalJPEG(t *testing.T) {
	t.Parallel()

	file, err := os.Open("../web/public" + seoSiteIdentity.SocialImage.Path)
	require.NoError(t, err)
	t.Cleanup(func() {
		require.NoError(t, file.Close())
	})

	config, format, err := image.DecodeConfig(file)
	require.NoError(t, err)
	assert.Equal(t, "jpeg", format)
	assert.Equal(t, "image/"+format, seoSocialImageType)
	assert.Equal(t, seoSocialImageWidth, config.Width)
	assert.Equal(t, seoSocialImageHeight, config.Height)
}

func TestSEOOrganizationLogoMatchesPhysicalPNG(t *testing.T) {
	t.Parallel()

	file, err := os.Open("../web/public" + seoSiteIdentity.Organization.Logo.Path)
	require.NoError(t, err)
	t.Cleanup(func() {
		require.NoError(t, file.Close())
	})

	config, format, err := image.DecodeConfig(file)
	require.NoError(t, err)
	assert.Equal(t, "png", format)
	assert.Equal(t, "image/"+format, seoSiteIdentity.Organization.Logo.Type)
	assert.Equal(t, seoSiteIdentity.Organization.Logo.Width, config.Width)
	assert.Equal(t, seoSiteIdentity.Organization.Logo.Height, config.Height)
}

func TestEmbeddedSiteIdentityManifestIsComplete(t *testing.T) {
	t.Parallel()

	assert.Equal(t, seoSiteIdentity.Origin, seoOrigin)
	assert.Equal(t, seoSiteIdentity.Brand, seoBrand)
	assert.Equal(t, seoSiteIdentity.Language, seoLanguage)
	assert.Equal(t, seoSiteIdentity.Social.Account, seoSocialAccount)
	assert.Equal(t, seoOrigin+seoSiteIdentity.SocialImage.Path, seoSocialImage)
	assert.Contains(t, seoSiteStructuredData, seoSiteIdentity.Social.Profile)
	assert.Contains(t, seoSiteStructuredData, seoSiteIdentity.Organization.Description)
	for _, alternateName := range seoSiteIdentity.Organization.AlternateNames {
		assert.Contains(t, seoSiteStructuredData, alternateName)
	}
}

func TestEmbeddedPublicSEOManifestIsComplete(t *testing.T) {
	t.Parallel()

	assert.Len(t, publicPageSEOMetadataByPath, 12)
	for _, path := range []string{
		"/",
		"/about",
		"/docs",
		"/openai-compatible-api",
		"/llm-cost-calculator",
		"/roleplay-ai-api",
		"/character-chat-api",
		"/ai-companion-api",
		"/pricing",
		"/rankings",
		"/privacy-policy",
		"/user-agreement",
	} {
		metadata, ok := publicPageSEOMetadataByPath[path]
		require.True(t, ok, path)
		assert.NotEmpty(t, metadata.Title, path)
		assert.NotEmpty(t, metadata.Description, path)
		assert.NotEmpty(t, metadata.Keywords, path)
		assert.NotEmpty(t, metadata.Sitemap.ChangeFrequency, path)
		assert.NotEmpty(t, metadata.Sitemap.Priority, path)
		assert.Positive(t, metadata.Sitemap.Order, path)
	}
}

func TestEmbeddedNoindexSEOManifestCoversApplicationRoutes(t *testing.T) {
	t.Parallel()

	assert.Len(t, noindexPageSEOMetadataByPath, 30)
	titles := make(map[string]string, len(noindexPageSEOMetadataByPath))
	for path, page := range noindexPageSEOMetadataByPath {
		assert.NotEmpty(t, page.Title, path)
		assert.NotEmpty(t, page.Description, path)
		assert.NotEmpty(t, page.Keywords, path)
		if duplicatePath, exists := titles[page.Title]; exists {
			t.Errorf("duplicate noindex title for %s and %s", duplicatePath, path)
		}
		titles[page.Title] = path
	}

	for path := range knownFrontendPaths {
		if path == "/404" {
			continue
		}
		if _, isPublic := publicPageSEOMetadataByPath[path]; isPublic {
			continue
		}
		_, exists := noindexPageSEOMetadataByPath[path]
		assert.True(t, exists, path)
	}

	for _, prefix := range knownFrontendPathPrefixes {
		basePath := strings.TrimSuffix(prefix, "/")
		if basePath == "/pricing" {
			continue
		}
		page, exists := noindexPageSEOMetadataByPath[basePath]
		assert.True(t, exists, basePath)
		assert.True(t, page.IncludeSubpaths, basePath)
	}
}

func TestSEOMetadataForPublicPages(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name          string
		path          string
		titleContains string
		keyword       string
		canonical     string
	}{
		{name: "home", path: "/", titleContains: "Affordable AI Model API", keyword: "transparent token pricing", canonical: "https://lakelm.com/"},
		{name: "pricing", path: "/pricing/", titleContains: "AI Model API Pricing", keyword: "input token price", canonical: "https://lakelm.com/pricing"},
		{name: "rankings", path: "/rankings", titleContains: "LakeLM Model Usage Snapshot", keyword: "LakeLM model usage", canonical: "https://lakelm.com/rankings"},
		{name: "about", path: "/about", titleContains: "About LakeLM AI Model API", keyword: "about LakeLM", canonical: "https://lakelm.com/about"},
		{name: "API quickstart", path: "/docs", titleContains: "API Quickstart", keyword: "Chat Completions API", canonical: "https://lakelm.com/docs"},
		{name: "OpenAI-compatible API", path: "/openai-compatible-api", titleContains: "OpenAI-Compatible API", keyword: "OpenAI compatible LLM API", canonical: "https://lakelm.com/openai-compatible-api"},
		{name: "LLM cost calculator", path: "/llm-cost-calculator", titleContains: "LLM API Cost Calculator", keyword: "AI token cost calculator", canonical: "https://lakelm.com/llm-cost-calculator"},
		{name: "roleplay API", path: "/roleplay-ai-api", titleContains: "Roleplay AI API", keyword: "character roleplay API", canonical: "https://lakelm.com/roleplay-ai-api"},
		{name: "character chat API", path: "/character-chat-api", titleContains: "Character Chat API", keyword: "multi-turn dialogue API", canonical: "https://lakelm.com/character-chat-api"},
		{name: "companion API", path: "/ai-companion-api", titleContains: "AI Companion API", keyword: "virtual companion API", canonical: "https://lakelm.com/ai-companion-api"},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()
			metadata := seoMetadataForPath(test.path)
			assert.Contains(t, metadata.title, test.titleContains)
			if test.path == "/" {
				assert.Equal(t, "LakeLM | Affordable AI Model API with Transparent Pricing", metadata.title)
			}
			assert.NotEmpty(t, metadata.description)
			assert.Contains(t, metadata.keywords, test.keyword)
			assert.Equal(t, test.canonical, metadata.canonical)
			if test.path == "/rankings" {
				assert.Equal(t, "noindex, nofollow", metadata.robots)
			} else {
				assert.Contains(t, metadata.robots, "index")
			}
		})
	}

	assert.Equal(t, "About LakeLM AI Model API | LakeLM", seoMetadataForPath("/about").title)
	assert.Equal(t, "API Quickstart for Chat Completions | LakeLM", seoMetadataForPath("/docs").title)
}

func TestSEOMetadataForModelAndPrivateRoutes(t *testing.T) {
	t.Parallel()

	modelMetadata := seoMetadataForPathWithModelLookup(
		"/pricing/deepseek%2Fdeepseek-v4-flash",
		func(modelName string) (seoModelMetadata, bool) {
			return seoModelMetadata{name: modelName}, true
		},
	)
	assert.Contains(t, modelMetadata.title, "deepseek/deepseek-v4-flash API Pricing")
	assert.Contains(t, modelMetadata.description, "character chat")
	assert.Contains(t, modelMetadata.robots, "index")
	assert.Equal(t, "https://lakelm.com/pricing/deepseek%2Fdeepseek-v4-flash", modelMetadata.canonical)
	assert.Contains(t, modelMetadata.structuredData, `"@type":"WebPage"`)
	assert.Contains(t, modelMetadata.structuredData, `"@type":"BreadcrumbList"`)
	assert.Contains(t, modelMetadata.structuredData, `"@type":"FAQPage"`)
	assert.Contains(t, modelMetadata.structuredData, `"@id":"https://lakelm.com/pricing/deepseek%2Fdeepseek-v4-flash#faq"`)
	assert.Contains(t, modelMetadata.structuredData, `"name":"deepseek/deepseek-v4-flash"`)
	assert.Contains(t, modelMetadata.structuredData, corePageSEOContentByPage["pricing"].ModelDetail.Description)
	assert.Contains(t, modelMetadata.structuredData, `"name":"AI Model Pricing"`)
	assert.Contains(t, modelMetadata.structuredData, "How should I test deepseek/deepseek-v4-flash")
	for _, item := range modelSEOFAQItems("deepseek/deepseek-v4-flash") {
		assert.Contains(t, modelMetadata.structuredData, item.question)
		assert.Contains(t, modelMetadata.structuredData, item.answer)
	}

	factMetadata := seoMetadataForPathWithModelLookup(
		"/pricing/lakelm%2Flong-dialogue-200k",
		func(modelName string) (seoModelMetadata, bool) {
			return seoModelMetadata{
				name:          modelName,
				providerName:  " LakeLM   Labs ",
				contextLength: 200_000,
				capabilities:  []string{"streaming", "system_prompt", "streaming", "vision"},
				endpointTypes: []string{"openai-response", "anthropic"},
			}, true
		},
	)
	assert.Equal(t, "lakelm/long-dialogue-200k API Pricing & 200K Context | LakeLM", factMetadata.title)
	assert.Contains(t, factMetadata.description, "200K-token context")
	assert.Contains(t, factMetadata.description, "LakeLM Labs provider")
	assert.Contains(t, factMetadata.keywords, "lakelm/long-dialogue-200k openai response endpoint")
	assert.Contains(t, factMetadata.keywords, "system prompt model")
	assert.Equal(t, 1, strings.Count(factMetadata.keywords, "streaming model"))
	assert.Contains(t, factMetadata.structuredData, `"description":"`+corePageSEOContentByPage["pricing"].ModelDetail.Description+`"`)
	assert.NotContains(t, factMetadata.structuredData, `"description":"`+factMetadata.description+`"`)
	factHTML := string(renderSEOMetadata(factMetadata))
	assert.Contains(t, factHTML, "<title>lakelm/long-dialogue-200k API Pricing &amp; 200K Context | LakeLM</title>")
	assert.Contains(t, factHTML, `name="description" content="`+factMetadata.description+`"`)
	assert.Contains(t, factHTML, "lakelm/long-dialogue-200k openai response endpoint")
	assert.Contains(t, factHTML, `id="lakelm-page-structured-data"`)

	missingModelMetadata := seoMetadataForPathWithModelLookup(
		"/pricing/not-a-real-model",
		func(string) (seoModelMetadata, bool) {
			return seoModelMetadata{}, false
		},
	)
	assert.Equal(t, "Model Not Found | LakeLM", missingModelMetadata.title)
	assert.Equal(t, "noindex, nofollow", missingModelMetadata.robots)
	assert.Equal(t, "https://lakelm.com/pricing", missingModelMetadata.canonical)
	assert.Empty(t, missingModelMetadata.structuredData)

	reservedModelMetadata := seoMetadataForPathWithModelLookup(
		"/pricing/alpha%20%26%20beta",
		func(modelName string) (seoModelMetadata, bool) {
			return seoModelMetadata{name: modelName}, modelName == "alpha & beta"
		},
	)
	assert.Equal(t, "https://lakelm.com/pricing/alpha%20%26%20beta", reservedModelMetadata.canonical)
	assert.Contains(t, reservedModelMetadata.structuredData, `"url":"https://lakelm.com/pricing/alpha%20%26%20beta"`)
	assert.Contains(t, reservedModelMetadata.structuredData, `"item":"https://lakelm.com/pricing/alpha%20%26%20beta"`)

	privateMetadata := seoMetadataForPath("/dashboard")
	assert.Equal(t, "Developer Dashboard | LakeLM", privateMetadata.title)
	assert.Equal(t, "https://lakelm.com/dashboard", privateMetadata.canonical)
	assert.Equal(t, "noindex, nofollow", privateMetadata.robots)
	for path, page := range noindexPageSEOMetadataByPath {
		metadata := seoMetadataForPath(path)
		assert.Equal(t, page.Title+" | LakeLM", metadata.title, path)
		assert.Equal(t, page.Description, metadata.description, path)
		assert.Equal(t, page.Keywords, metadata.keywords, path)
		assert.Equal(t, seoOrigin+path, metadata.canonical, path)
		assert.Equal(t, "noindex, nofollow", metadata.robots, path)
		assert.False(t, metadata.notFound, path)
	}
	assert.Equal(t, "Developer Dashboard | LakeLM", seoMetadataForPath("/dashboard/overview").title)
	assert.Equal(t, "System Settings | LakeLM", seoMetadataForPath("/system-settings/security").title)
	assert.Equal(t, "Page Not Found | LakeLM", seoMetadataForPath("/keys/not-a-route").title)

	missingPageMetadata := seoMetadataForPath("/not-a-real-page")
	assert.Equal(t, "Page Not Found | LakeLM", missingPageMetadata.title)
	assert.Contains(t, missingPageMetadata.description, "could not be found")
	assert.Empty(t, missingPageMetadata.canonical)
	assert.Equal(t, "noindex, nofollow", missingPageMetadata.robots)

	privacyMetadata := seoMetadataForPath("/privacy-policy")
	assert.Equal(t, "noindex, nofollow", privacyMetadata.robots)

	agreementMetadata := seoMetadataForPath("/user-agreement")
	assert.Equal(t, "noindex, nofollow", agreementMetadata.robots)

	configuredPrivacy := seoMetadataForPathWithLookups(
		"/privacy-policy",
		func(string) (seoModelMetadata, bool) { return seoModelMetadata{}, false },
		func(path string) bool { return path == "/privacy-policy" },
	)
	assert.Equal(t, "index, follow, max-image-preview:large", configuredPrivacy.robots)
	assert.Contains(t, configuredPrivacy.structuredData, `"@type":"WebPage"`)
	assert.Contains(t, configuredPrivacy.structuredData, `"@type":"BreadcrumbList"`)
}

func TestSEOMetadataRespectsPublicModuleAccess(t *testing.T) {
	t.Parallel()

	findModel := func(modelName string) (seoModelMetadata, bool) {
		return seoModelMetadata{name: modelName}, true
	}
	publicAccess := func(string) middleware.HeaderNavModuleAccess {
		return middleware.HeaderNavModuleAccess{Enabled: true}
	}
	requireAuth := func(string) middleware.HeaderNavModuleAccess {
		return middleware.HeaderNavModuleAccess{Enabled: true, RequireAuth: true}
	}
	disabled := func(string) middleware.HeaderNavModuleAccess {
		return middleware.HeaderNavModuleAccess{}
	}

	for _, path := range []string{"/pricing", "/pricing/example-model"} {
		metadata := applySEOModuleAccess(
			path,
			seoMetadataForPathWithModelLookup(path, findModel),
			publicAccess,
		)
		assert.Contains(t, metadata.robots, "index", path)
		assert.NotEmpty(t, metadata.canonical, path)
		assert.NotEmpty(t, metadata.structuredData, path)
		assert.Equal(t, http.StatusOK, frontendDocumentStatus(path, metadata), path)
	}
	rankings := applySEOModuleAccess(
		"/rankings",
		seoMetadataForPathWithModelLookup("/rankings", findModel),
		publicAccess,
	)
	assert.Equal(t, "noindex, nofollow", rankings.robots)
	assert.Equal(t, "https://lakelm.com/rankings", rankings.canonical)
	assert.NotEmpty(t, rankings.structuredData)
	assert.Equal(t, http.StatusOK, frontendDocumentStatus("/rankings", rankings))

	for _, path := range []string{"/pricing", "/pricing/example-model", "/rankings"} {
		metadata := applySEOModuleAccess(
			path,
			seoMetadataForPathWithModelLookup(path, findModel),
			requireAuth,
		)
		assert.Equal(t, "Sign In Required | LakeLM", metadata.title, path)
		assert.Equal(t, "noindex, nofollow", metadata.robots, path)
		assert.Empty(t, metadata.canonical, path)
		assert.Empty(t, metadata.structuredData, path)
		assert.Equal(t, http.StatusOK, frontendDocumentStatus(path, metadata), path)
	}

	for _, path := range []string{"/pricing", "/pricing/example-model", "/rankings"} {
		metadata := applySEOModuleAccess(
			path,
			seoMetadataForPathWithModelLookup(path, findModel),
			disabled,
		)
		assert.Equal(t, "Page Not Found | LakeLM", metadata.title, path)
		assert.Equal(t, "noindex, nofollow", metadata.robots, path)
		assert.Empty(t, metadata.canonical, path)
		assert.Empty(t, metadata.structuredData, path)
		assert.Equal(t, http.StatusNotFound, frontendDocumentStatus(path, metadata), path)
	}
}

func TestEmbeddedModelDetailFAQManifest(t *testing.T) {
	t.Parallel()

	require.Len(t, modelSEOFAQTemplates, 3)
	items := modelSEOFAQItems("vendor/model-x")
	require.Len(t, items, len(modelSEOFAQTemplates))
	for index, template := range modelSEOFAQTemplates {
		assert.Equal(t, strings.ReplaceAll(template.Question, "{{modelName}}", "vendor/model-x"), items[index].question)
		assert.Equal(t, strings.ReplaceAll(template.Answer, "{{modelName}}", "vendor/model-x"), items[index].answer)
		assert.NotContains(t, items[index].question, "{{modelName}}")
		assert.NotContains(t, items[index].answer, "{{modelName}}")
	}
}

func TestEmbeddedCorePageStructuredContentManifestsAreComplete(t *testing.T) {
	t.Parallel()

	expectedCounts := map[string]int{
		"home":     6,
		"about":    0,
		"pricing":  3,
		"rankings": 3,
	}
	require.Len(t, corePageSEOContentByPage, len(expectedCounts))
	for page, expectedCount := range expectedCounts {
		content, ok := corePageSEOContentByPage[page]
		require.True(t, ok, page)
		assert.NotEmpty(t, content.Page.Name, page)
		assert.NotEmpty(t, content.Page.Description, page)
		if page != "home" {
			assert.NotEmpty(t, content.Page.BreadcrumbName, page)
		}
		items := content.faqItems
		require.Len(t, items, expectedCount, page)
		questions := make(map[string]struct{}, len(items))
		for _, item := range items {
			assert.NotEmpty(t, item.question, page)
			assert.NotEmpty(t, item.answer, page)
			_, duplicate := questions[item.question]
			assert.False(t, duplicate, page+": "+item.question)
			questions[item.question] = struct{}{}
		}
	}

	assert.Equal(t, homeSEOFAQItems, corePageSEOContentByPage["home"].faqItems)
	assert.Equal(t, pricingSEOFAQItems, corePageSEOContentByPage["pricing"].faqItems)
	assert.Equal(t, rankingsSEOFAQItems, corePageSEOContentByPage["rankings"].faqItems)
}

func TestPricingStructuredDataIncludesCurrentModelCatalog(t *testing.T) {
	t.Parallel()

	script := pricingPageStructuredData([]string{
		" zeta/model ",
		"",
		"alpha & beta",
		"zeta/model",
	})
	encoded := strings.TrimSuffix(strings.TrimPrefix(script, pageStructuredDataPrefix), pageStructuredDataSuffix)
	var document struct {
		Graph []map[string]any `json:"@graph"`
	}
	require.NoError(t, json.Unmarshal([]byte(encoded), &document))
	require.NotEmpty(t, document.Graph)

	page := document.Graph[0]
	mainEntity, ok := page["mainEntity"].(map[string]any)
	require.True(t, ok)
	assert.Equal(t, seoOrigin+"/pricing#model-catalog", mainEntity["@id"])

	var catalog map[string]any
	for _, node := range document.Graph {
		if node["@type"] == "ItemList" {
			catalog = node
			break
		}
	}
	require.NotNil(t, catalog)
	assert.Equal(t, float64(2), catalog["numberOfItems"])
	items, ok := catalog["itemListElement"].([]any)
	require.True(t, ok)
	require.Len(t, items, 2)

	firstItem, ok := items[0].(map[string]any)
	require.True(t, ok)
	assert.Equal(t, float64(1), firstItem["position"])
	assert.Equal(t, "alpha & beta", firstItem["name"])
	assert.Equal(t, seoOrigin+"/pricing/alpha%20%26%20beta", firstItem["url"])

	secondItem, ok := items[1].(map[string]any)
	require.True(t, ok)
	assert.Equal(t, float64(2), secondItem["position"])
	assert.Equal(t, "zeta/model", secondItem["name"])
	assert.Equal(t, seoOrigin+"/pricing/zeta%2Fmodel", secondItem["url"])
}

func TestPricingStructuredDataCapsCatalogEntries(t *testing.T) {
	t.Parallel()

	modelNames := make([]string, 0, 106)
	for index := 0; index < 105; index++ {
		modelNames = append(modelNames, "model-"+strconv.Itoa(index))
	}
	modelNames = append(modelNames, "model-0")
	catalog := pricingCatalogStructuredData(modelNames, seoOrigin+"/pricing")
	require.NotNil(t, catalog)
	assert.Equal(t, 105, catalog["numberOfItems"])
	items, ok := catalog["itemListElement"].([]any)
	require.True(t, ok)
	assert.Len(t, items, maxPricingStructuredModels)
}

func TestEncodeModelPathSegmentMatchesBrowserEncoding(t *testing.T) {
	t.Parallel()

	tests := map[string]string{
		"vendor/model": "vendor%2Fmodel",
		"alpha & beta": "alpha%20%26%20beta",
		"a+b:c@d":      "a%2Bb%3Ac%40d",
		"100% sure":    "100%25%20sure",
		"模型/长对话":       "%E6%A8%A1%E5%9E%8B%2F%E9%95%BF%E5%AF%B9%E8%AF%9D",
		"!\"'()*-._~":  "!%22'()*-._~",
	}

	for modelName, expected := range tests {
		modelName := modelName
		expected := expected
		t.Run(modelName, func(t *testing.T) {
			t.Parallel()
			encoded := encodeModelPathSegment(modelName)
			assert.Equal(t, expected, encoded)
			decoded, err := url.PathUnescape(encoded)
			require.NoError(t, err)
			assert.Equal(t, modelName, decoded)
		})
	}
}

func TestEmbeddedDocsAndSolutionStructuredContentManifestsAreComplete(t *testing.T) {
	t.Parallel()

	assert.Equal(t, "LakeLM API Quickstart", docsSEOContent.PageName)
	require.Len(t, docsSEOContent.Steps, 4)
	require.Len(t, docsSEOContent.faqItems, 3)
	docsScript := seoPageStructuredData["/docs"]
	for _, step := range docsSEOContent.Steps {
		assert.Contains(t, docsScript, step.Title)
		assert.Contains(t, docsScript, step.Description)
	}
	for _, item := range docsSEOContent.faqItems {
		assert.Contains(t, docsScript, item.question)
		assert.Contains(t, docsScript, item.answer)
	}

	expectedSlugs := []string{
		"roleplay-ai-api",
		"character-chat-api",
		"ai-companion-api",
		"openai-compatible-api",
		"llm-cost-calculator",
	}
	require.Len(t, solutionSEOContentBySlug, len(expectedSlugs))
	for _, slug := range expectedSlugs {
		content, ok := solutionSEOContentBySlug[slug]
		require.True(t, ok, slug)
		assert.NotEmpty(t, content.Label, slug)
		assert.NotEmpty(t, content.Title, slug)
		assert.NotEmpty(t, content.Summary, slug)
		require.Len(t, content.faqItems, 3, slug)
		script := seoPageStructuredData["/"+slug]
		assert.Contains(t, script, content.Label)
		assert.Contains(t, script, content.Title)
		assert.Contains(t, script, content.Summary)
		for _, item := range content.faqItems {
			assert.Contains(t, script, item.question)
			assert.Contains(t, script, item.answer)
		}
	}
}

func TestIndexableLegalContentRequiresInlineDocument(t *testing.T) {
	t.Parallel()

	assert.False(t, isIndexableLegalContent(""))
	assert.False(t, isIndexableLegalContent("   "))
	assert.False(t, isIndexableLegalContent("https://example.com/privacy"))
	assert.False(t, isIndexableLegalContent("  http://example.com/terms  "))
	assert.False(t, isIndexableLegalContent("HTTPS://example.com/privacy"))
	assert.True(t, isIndexableLegalContent("https://"))
	assert.True(t, isIndexableLegalContent("# Privacy Policy\n\nWe collect account data."))
	assert.True(t, isIndexableLegalContent("<h1>Terms of Service</h1>"))
}

func TestFrontendDocumentStatusPreventsSoft404s(t *testing.T) {
	t.Parallel()

	for _, path := range []string{
		"/",
		"/about",
		"/pricing",
		"/docs",
		"/sign-in",
		"/dashboard/overview",
		"/models/routing",
		"/console/token",
	} {
		assert.Equal(t, http.StatusOK, frontendDocumentStatus(path, seoMetadataForPath(path)), path)
	}

	validModel := seoMetadataForPathWithModelLookup(
		"/pricing/example-model",
		func(modelName string) (seoModelMetadata, bool) {
			return seoModelMetadata{name: modelName}, true
		},
	)
	assert.Equal(t, http.StatusOK, frontendDocumentStatus("/pricing/example-model", validModel))

	missingModel := seoMetadataForPathWithModelLookup(
		"/pricing/missing-model",
		func(string) (seoModelMetadata, bool) {
			return seoModelMetadata{}, false
		},
	)
	assert.Equal(t, http.StatusNotFound, frontendDocumentStatus("/pricing/missing-model", missingModel))
	assert.Equal(t, http.StatusNotFound, frontendDocumentStatus("/404", seoMetadataForPath("/404")))
	assert.Equal(t, http.StatusNotFound, frontendDocumentStatus("/not-a-real-page", seoMetadataForPath("/not-a-real-page")))
}

func TestCanonicalFrontendRedirectTarget(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		path     string
		rawQuery string
		target   string
		redirect bool
	}{
		{name: "public page", path: "/pricing/", target: "/pricing", redirect: true},
		{name: "multiple trailing slashes", path: "/docs///", target: "/docs", redirect: true},
		{name: "query string", path: "/roleplay-ai-api/", rawQuery: "utm_source=search&utm_campaign=launch", target: "/roleplay-ai-api?utm_source=search&utm_campaign=launch", redirect: true},
		{name: "model page", path: "/pricing/example-model/", target: "/pricing/example-model", redirect: true},
		{name: "private app page", path: "/dashboard/overview/", target: "/dashboard/overview", redirect: true},
		{name: "root", path: "/", redirect: false},
		{name: "already canonical", path: "/pricing", redirect: false},
		{name: "unknown page", path: "/not-a-real-page/", redirect: false},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			target, redirect := canonicalFrontendRedirectTarget(test.path, test.rawQuery)
			assert.Equal(t, test.target, target)
			assert.Equal(t, test.redirect, redirect)
		})
	}
}

func TestCanonicalModelRedirectTarget(t *testing.T) {
	t.Parallel()

	metadata := routeSEOMetadata{
		canonical: seoOrigin + "/pricing/alpha%20%26%20beta",
		robots:    "index, follow, max-image-preview:large",
	}

	target, redirect := canonicalModelRedirectTarget(
		"/pricing/alpha%20&%20beta",
		"utm_source=search",
		metadata,
	)
	assert.True(t, redirect)
	assert.Equal(t, "/pricing/alpha%20%26%20beta?utm_source=search", target)

	target, redirect = canonicalModelRedirectTarget(
		"/pricing/alpha%20%26%20beta",
		"",
		metadata,
	)
	assert.False(t, redirect)
	assert.Empty(t, target)

	metadata.robots = "noindex, nofollow"
	_, redirect = canonicalModelRedirectTarget(
		"/pricing/alpha%20&%20beta",
		"",
		metadata,
	)
	assert.False(t, redirect)
}

func TestFrontendDocumentHandlerCanonicalizesModelPathEncoding(t *testing.T) {
	t.Parallel()
	gin.SetMode(gin.TestMode)

	modelNames := map[string]struct{}{
		"alpha & beta": {},
		"vendor/model": {},
	}
	getMetadata := func(path string) routeSEOMetadata {
		return seoMetadataForPathWithModelLookup(
			path,
			func(modelName string) (seoModelMetadata, bool) {
				_, exists := modelNames[modelName]
				return seoModelMetadata{name: modelName}, exists
			},
		)
	}
	router := gin.New()
	router.NoRoute(frontendDocumentHandler([]byte("<html></html>"), getMetadata))

	tests := []struct {
		requestURL string
		target     string
	}{
		{
			requestURL: "/pricing/alpha%20&%20beta?utm_source=search",
			target:     "/pricing/alpha%20%26%20beta?utm_source=search",
		},
		{
			requestURL: "/pricing/vendor%2Fmodel/",
			target:     "/pricing/vendor%2Fmodel",
		},
	}

	for _, test := range tests {
		recorder := httptest.NewRecorder()
		request := httptest.NewRequest(http.MethodGet, test.requestURL, nil)
		router.ServeHTTP(recorder, request)

		assert.Equal(t, http.StatusPermanentRedirect, recorder.Code, test.requestURL)
		assert.Equal(t, test.target, recorder.Header().Get("Location"), test.requestURL)
		assert.Equal(t, "no-cache", recorder.Header().Get("Cache-Control"), test.requestURL)
	}

	canonicalRecorder := httptest.NewRecorder()
	canonicalRequest := httptest.NewRequest(http.MethodGet, "/pricing/alpha%20%26%20beta", nil)
	router.ServeHTTP(canonicalRecorder, canonicalRequest)
	assert.Equal(t, http.StatusOK, canonicalRecorder.Code)
	assert.Empty(t, canonicalRecorder.Header().Get("Location"))
}

func TestFrontendDocumentHandlerReturnsActualHTTPStatus(t *testing.T) {
	t.Parallel()
	gin.SetMode(gin.TestMode)

	shell := []byte("<html><head>" + seoStartMarker + "old" + seoEndMarker + "</head><body>app</body></html>")
	router := gin.New()
	router.NoRoute(frontendDocumentHandler(shell, seoMetadataForPath))

	tests := []struct {
		path       string
		statusCode int
		bodyText   string
		robots     string
	}{
		{path: "/about", statusCode: http.StatusOK, bodyText: "About LakeLM AI Model API", robots: "index, follow"},
		{path: "/dashboard/overview", statusCode: http.StatusOK, bodyText: "Developer Dashboard", robots: "noindex, nofollow"},
		{path: "/console/token", statusCode: http.StatusOK, bodyText: "Developer Console", robots: "noindex, nofollow"},
		{path: "/pricing/missing-model", statusCode: http.StatusNotFound, bodyText: "Model Not Found", robots: "noindex, nofollow"},
		{path: "/not-a-real-page", statusCode: http.StatusNotFound, bodyText: "Page Not Found", robots: "noindex, nofollow"},
	}

	for _, test := range tests {
		recorder := httptest.NewRecorder()
		request := httptest.NewRequest(http.MethodGet, test.path, nil)
		router.ServeHTTP(recorder, request)

		assert.Equal(t, test.statusCode, recorder.Code, test.path)
		assert.Equal(t, "text/html; charset=utf-8", recorder.Header().Get("Content-Type"), test.path)
		assert.Equal(t, "no-cache", recorder.Header().Get("Cache-Control"), test.path)
		assert.Contains(t, recorder.Body.String(), test.bodyText, test.path)
		assert.Contains(t, recorder.Body.String(), `content="`+test.robots, test.path)
		if test.path == "/not-a-real-page" {
			assert.NotContains(t, recorder.Body.String(), `rel="canonical"`, test.path)
			assert.NotContains(t, recorder.Body.String(), `property="og:url"`, test.path)
		}
	}

	redirectRecorder := httptest.NewRecorder()
	redirectRequest := httptest.NewRequest(http.MethodGet, "/pricing/?utm_source=search&utm_campaign=launch", nil)
	router.ServeHTTP(redirectRecorder, redirectRequest)

	assert.Equal(t, http.StatusPermanentRedirect, redirectRecorder.Code)
	assert.Equal(t, "/pricing?utm_source=search&utm_campaign=launch", redirectRecorder.Header().Get("Location"))
	assert.Equal(t, "no-cache", redirectRecorder.Header().Get("Cache-Control"))
}

func TestApplyRouteSEOReplacesAndEscapesMetadata(t *testing.T) {
	t.Parallel()

	shell := []byte("<head>" + seoStartMarker + "old" + seoEndMarker + "</head>")
	result := string(applyRouteSEO(shell, "/about"))
	escaped := string(renderSEOMetadata(routeSEOMetadata{
		title:       "<script>alert(1)</script> API Pricing",
		description: "Safe description",
		keywords:    "safe keywords",
		canonical:   "https://lakelm.com/pricing",
		robots:      "noindex, nofollow",
	}))

	require.Contains(t, escaped, "&lt;script&gt;alert(1)&lt;/script&gt; API Pricing")
	assert.Contains(t, escaped, `name="keywords" content="safe keywords"`)
	assert.Contains(t, result, `property="og:locale" content="en_US"`)
	assert.Contains(t, result, `property="og:image:width" content="1200"`)
	assert.Contains(t, result, `property="og:image:height" content="630"`)
	assert.Contains(t, result, `property="og:image:secure_url" content="https://lakelm.com/lakelm-social-card.jpg"`)
	assert.Contains(t, result, `name="twitter:card" content="summary_large_image"`)
	assert.Contains(t, result, `name="twitter:site" content="@lakelm_api"`)
	assert.Contains(t, result, `/lakelm-social-card.jpg`)
	assert.False(t, strings.Contains(escaped, "<script>alert(1)</script>"))
	assert.NotContains(t, result, ">old<")
}

func TestStructuredDataIsInjectedForHomeAndSolutionPages(t *testing.T) {
	t.Parallel()

	shell := []byte("<head>" + seoStartMarker + "old" + seoEndMarker + "</head>")
	home := string(applyRouteSEO(shell, "/"))

	assert.Contains(t, home, `id="lakelm-site-structured-data"`)
	assert.Contains(t, home, `"@type":"Organization"`)
	assert.Contains(t, home, `"description":"LakeLM helps developers compare AI model quality and token pricing`)
	assert.Contains(t, home, `"sameAs":["https://x.com/lakelm_api"]`)
	assert.Contains(t, home, `"alternateName":["LakeLM API","lakelm.com"]`)
	assert.Contains(t, home, `"url":"https://lakelm.com/lakelm-organization-logo.png"`)
	assert.Contains(t, home, `"contentUrl":"https://lakelm.com/lakelm-organization-logo.png"`)
	assert.Contains(t, home, `"width":256`)
	assert.Contains(t, home, `"height":256`)
	assert.Equal(t, 1, strings.Count(home, `id="lakelm-page-structured-data"`))
	assert.Contains(t, home, `"@type":"WebPage"`)
	assert.Contains(t, home, `"@type":"FAQPage"`)
	assert.Contains(t, home, `"name":"What is LakeLM?"`)
	assert.Contains(t, home, `"isPartOf":{"@id":"https://lakelm.com/#webpage"}`)

	tests := []struct {
		path     string
		question string
	}{
		{path: "/docs", question: "Where do I find a LakeLM model ID?"},
		{path: "/roleplay-ai-api", question: "What is a roleplay AI API?"},
		{path: "/character-chat-api", question: "How do I reduce character drift?"},
		{path: "/ai-companion-api", question: "How should I evaluate an AI companion model?"},
		{path: "/openai-compatible-api", question: "Is LakeLM a drop-in replacement for every OpenAI endpoint?"},
		{path: "/llm-cost-calculator", question: "How does the LLM cost calculator estimate cost?"},
	}

	for _, test := range tests {
		landing := string(applyRouteSEO(shell, test.path))
		assert.NotContains(t, landing, `id="lakelm-site-structured-data"`)
		assert.Contains(t, landing, `id="lakelm-page-structured-data"`)
		assert.Contains(t, landing, `"@type":"WebPage"`)
		assert.Contains(t, landing, `"@type":"BreadcrumbList"`)
		assert.Contains(t, landing, `"breadcrumb":{"@id":"https://lakelm.com`)
		assert.Contains(t, landing, `#breadcrumb"}`)
		assert.Contains(t, landing, `"@type":"BreadcrumbList"`)
		assert.Contains(t, landing, `"@type":"FAQPage"`)
		assert.Contains(t, landing, `#faq"`)
		assert.Contains(t, landing, `#webpage"}`)
		assert.Contains(t, landing, test.question)
		if test.path == "/docs" {
			assert.Contains(t, landing, `"@type":"HowTo"`)
			assert.Contains(t, landing, `"@type":"HowToStep"`)
			assert.Contains(t, landing, `"mainEntity":{"@id":"https://lakelm.com/docs#quickstart"}`)
		}
	}

	private := string(applyRouteSEO(shell, "/dashboard"))
	assert.NotContains(t, private, `id="lakelm-site-structured-data"`)
	assert.NotContains(t, private, `id="lakelm-page-structured-data"`)
}

func TestStructuredDataIsInjectedForCorePublicPages(t *testing.T) {
	t.Parallel()

	shell := []byte("<head>" + seoStartMarker + "old" + seoEndMarker + "</head>")
	tests := []struct {
		path     string
		pageType string
		name     string
	}{
		{path: "/about", pageType: "AboutPage", name: "About LakeLM"},
		{path: "/pricing", pageType: "CollectionPage", name: "AI model pricing"},
		{path: "/rankings", pageType: "CollectionPage", name: "LakeLM Model Usage Snapshot"},
	}

	for _, test := range tests {
		landing := string(applyRouteSEO(shell, test.path))
		assert.Contains(t, landing, `id="lakelm-page-structured-data"`)
		assert.Contains(t, landing, `"@type":"`+test.pageType+`"`)
		assert.Contains(t, landing, `"@type":"BreadcrumbList"`)
		assert.Contains(t, landing, test.name)
	}
}

func TestPricingStructuredDataIncludesPricingFAQ(t *testing.T) {
	t.Parallel()

	shell := []byte("<head>" + seoStartMarker + "old" + seoEndMarker + "</head>")
	landing := string(applyRouteSEO(shell, "/pricing"))

	assert.Contains(t, landing, `"@type":"FAQPage"`)
	assert.Contains(t, landing, `"@id":"https://lakelm.com/pricing#faq"`)
	assert.Contains(t, landing, `"isPartOf":{"@id":"https://lakelm.com/pricing#webpage"}`)
	for _, item := range pricingSEOFAQItems {
		assert.Contains(t, landing, item.question)
		assert.Contains(t, landing, item.answer)
	}
}

func TestRankingsStructuredDataIncludesRankingsFAQ(t *testing.T) {
	t.Parallel()

	shell := []byte("<head>" + seoStartMarker + "old" + seoEndMarker + "</head>")
	landing := string(applyRouteSEO(shell, "/rankings"))

	assert.Contains(t, landing, `"@type":"FAQPage"`)
	assert.Contains(t, landing, `"@id":"https://lakelm.com/rankings#faq"`)
	assert.Contains(t, landing, `"isPartOf":{"@id":"https://lakelm.com/rankings#webpage"}`)
	for _, item := range rankingsSEOFAQItems {
		assert.Contains(t, landing, item.question)
		assert.Contains(t, landing, item.answer)
	}
}

func TestRenderSitemapAddsSortedUniqueModelPages(t *testing.T) {
	t.Parallel()

	sitemap, err := renderSitemap([]string{
		"zeta/model",
		"alpha & beta",
		"a+b:c@d",
		"模型/长对话",
		"zeta/model",
		" ",
	}, nil)
	require.NoError(t, err)
	result := string(sitemap)

	assert.True(t, strings.HasPrefix(result, xml.Header))
	assert.Contains(t, result, "https://lakelm.com/pricing/alpha%20%26%20beta")
	assert.Contains(t, result, "https://lakelm.com/pricing/a%2Bb%3Ac%40d")
	assert.Contains(t, result, "https://lakelm.com/pricing/%E6%A8%A1%E5%9E%8B%2F%E9%95%BF%E5%AF%B9%E8%AF%9D")
	assert.Contains(t, result, "https://lakelm.com/pricing/zeta%2Fmodel")
	assert.Equal(t, 1, strings.Count(result, "https://lakelm.com/pricing/zeta%2Fmodel"))
	assert.Less(
		t,
		strings.Index(result, "https://lakelm.com/pricing/alpha%20%26%20beta"),
		strings.Index(result, "https://lakelm.com/pricing/zeta%2Fmodel"),
	)
	assert.NotContains(t, result, "/dashboard")
	assert.NotContains(t, result, "/privacy-policy")
}

func TestRenderSitemapUsesEveryIndexableManifestPage(t *testing.T) {
	t.Parallel()

	sitemap, err := renderSitemap(nil, nil)
	require.NoError(t, err)
	result := string(sitemap)

	for path, page := range publicPageSEOMetadataByPath {
		location := seoOrigin + path
		if page.Indexable {
			assert.Equal(t, 1, strings.Count(result, "<loc>"+location+"</loc>"), path)
			assert.Contains(t, result, "<changefreq>"+page.Sitemap.ChangeFrequency+"</changefreq>", path)
			assert.Contains(t, result, "<priority>"+page.Sitemap.Priority+"</priority>", path)
		} else {
			assert.NotContains(t, result, "<loc>"+location+"</loc>", path)
		}
	}
}

func TestRenderSitemapAddsOnlyConfiguredInlineLegalPages(t *testing.T) {
	t.Parallel()

	sitemap, err := renderSitemap(nil, []string{
		"/privacy-policy",
		"/not-a-route",
		"/privacy-policy/",
	})
	require.NoError(t, err)
	result := string(sitemap)

	assert.Equal(t, 1, strings.Count(result, "https://lakelm.com/privacy-policy"))
	assert.NotContains(t, result, "https://lakelm.com/user-agreement")
	assert.NotContains(t, result, "/not-a-route")
}

func TestRenderSitemapRespectsPublicModuleAccess(t *testing.T) {
	t.Parallel()

	access := func(module string) middleware.HeaderNavModuleAccess {
		switch module {
		case "pricing":
			return middleware.HeaderNavModuleAccess{Enabled: true, RequireAuth: true}
		case "rankings":
			return middleware.HeaderNavModuleAccess{}
		default:
			return middleware.HeaderNavModuleAccess{Enabled: true}
		}
	}
	sitemap, err := renderSitemapWithModuleAccess([]string{"test-model"}, nil, access)
	require.NoError(t, err)
	result := string(sitemap)

	assert.NotContains(t, result, "https://lakelm.com/pricing")
	assert.NotContains(t, result, "https://lakelm.com/pricing/test-model")
	assert.NotContains(t, result, "https://lakelm.com/rankings")
	assert.Contains(t, result, "https://lakelm.com/docs")
}

func TestSitemapHandlerReturnsXML(t *testing.T) {
	t.Parallel()
	gin.SetMode(gin.TestMode)

	router := gin.New()
	router.GET(
		"/sitemap.xml",
		sitemapHandler(
			func() []string { return []string{"test-model"} },
			func() []string { return []string{"/user-agreement"} },
			func(string) middleware.HeaderNavModuleAccess {
				return middleware.HeaderNavModuleAccess{Enabled: true}
			},
		),
	)
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/sitemap.xml", nil)

	router.ServeHTTP(recorder, request)

	assert.Equal(t, http.StatusOK, recorder.Code)
	assert.Equal(t, "application/xml; charset=utf-8", recorder.Header().Get("Content-Type"))
	assert.Equal(t, "public, max-age=300", recorder.Header().Get("Cache-Control"))
	assert.Contains(t, recorder.Body.String(), "https://lakelm.com/pricing/test-model")
	assert.Contains(t, recorder.Body.String(), "https://lakelm.com/user-agreement")
}
