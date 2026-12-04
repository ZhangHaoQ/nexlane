package router

import (
	"bytes"
	"embed"
	"encoding/json"
	"encoding/xml"
	"html"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/controller"
	"github.com/QuantumNous/new-api/middleware"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/setting/system_setting"
	webassets "github.com/QuantumNous/new-api/web"
	"github.com/gin-contrib/gzip"
	"github.com/gin-contrib/static"
	"github.com/gin-gonic/gin"
)

// WebAssets holds the embedded dashboard frontend assets.
type WebAssets struct {
	BuildFS   embed.FS
	IndexPage []byte
}

type routeSEOMetadata struct {
	title          string
	description    string
	keywords       string
	canonical      string
	robots         string
	structuredData string
	notFound       bool
}

type publicPageSEOMetadata struct {
	Title       string                    `json:"title"`
	Description string                    `json:"description"`
	Keywords    string                    `json:"keywords"`
	Indexable   bool                      `json:"indexable"`
	Sitemap     publicPageSitemapMetadata `json:"sitemap"`
}

type publicPageSitemapMetadata struct {
	ChangeFrequency string `json:"changeFrequency"`
	Priority        string `json:"priority"`
	Order           int    `json:"order"`
}

type noindexPageSEOMetadata struct {
	Title           string `json:"title"`
	Description     string `json:"description"`
	Keywords        string `json:"keywords"`
	IncludeSubpaths bool   `json:"includeSubpaths"`
}

type siteIdentityAsset struct {
	Path   string `json:"path"`
	Type   string `json:"type"`
	Width  int    `json:"width"`
	Height int    `json:"height"`
}

type siteIdentityManifest struct {
	Origin   string `json:"origin"`
	Brand    string `json:"brand"`
	Language string `json:"language"`
	Locale   string `json:"locale"`
	Social   struct {
		Account string `json:"account"`
		Profile string `json:"profile"`
	} `json:"social"`
	SocialImage struct {
		siteIdentityAsset
		Alt string `json:"alt"`
	} `json:"socialImage"`
	Organization struct {
		Description    string            `json:"description"`
		AlternateNames []string          `json:"alternateNames"`
		Logo           siteIdentityAsset `json:"logo"`
	} `json:"organization"`
}

type seoModelMetadata struct {
	name          string
	providerName  string
	contextLength int64
	capabilities  []string
	endpointTypes []string
}

type seoModelLookup func(modelName string) (seoModelMetadata, bool)

type seoLegalLookup func(path string) bool

type seoModuleAccessLookup func(module string) middleware.HeaderNavModuleAccess

type sitemapURL struct {
	Location        string `xml:"loc"`
	ChangeFrequency string `xml:"changefreq,omitempty"`
	Priority        string `xml:"priority,omitempty"`
}

type sitemapDocument struct {
	XMLName xml.Name     `xml:"urlset"`
	XMLNS   string       `xml:"xmlns,attr"`
	URLs    []sitemapURL `xml:"url"`
}

const (
	seoStartMarker = "<!--seo:start-->"
	seoEndMarker   = "<!--seo:end-->"
)

var (
	seoSiteIdentity       = mustLoadSiteIdentity()
	seoOrigin             = seoSiteIdentity.Origin
	seoBrand              = seoSiteIdentity.Brand
	seoLanguage           = seoSiteIdentity.Language
	seoSocialImage        = seoOrigin + seoSiteIdentity.SocialImage.Path
	seoSocialImageType    = seoSiteIdentity.SocialImage.Type
	seoSocialImageWidth   = seoSiteIdentity.SocialImage.Width
	seoSocialImageHeight  = seoSiteIdentity.SocialImage.Height
	seoSocialAccount      = seoSiteIdentity.Social.Account
	seoSiteStructuredData = createSiteStructuredData()
)

func mustLoadSiteIdentity() siteIdentityManifest {
	var identity siteIdentityManifest
	if err := common.Unmarshal(webassets.SiteIdentityManifest, &identity); err != nil {
		panic("invalid embedded site identity manifest: " + err.Error())
	}
	origin, err := url.Parse(identity.Origin)
	if err != nil || origin.Scheme != "https" || origin.Host == "" || origin.Path != "" || strings.HasSuffix(identity.Origin, "/") {
		panic("site identity origin must be an HTTPS origin without a trailing slash")
	}
	profile, err := url.Parse(identity.Social.Profile)
	if err != nil || profile.Scheme != "https" || profile.Host == "" {
		panic("site identity social profile must be an HTTPS URL")
	}
	if strings.TrimSpace(identity.Brand) == "" || strings.TrimSpace(identity.Language) == "" || strings.TrimSpace(identity.Locale) == "" || !strings.HasPrefix(identity.Social.Account, "@") || strings.TrimSpace(identity.SocialImage.Alt) == "" || strings.TrimSpace(identity.Organization.Description) == "" || len(identity.Organization.AlternateNames) == 0 {
		panic("incomplete embedded site identity manifest")
	}
	for _, asset := range []siteIdentityAsset{identity.SocialImage.siteIdentityAsset, identity.Organization.Logo} {
		if !strings.HasPrefix(asset.Path, "/") || strings.TrimSpace(asset.Type) == "" || asset.Width < 1 || asset.Height < 1 {
			panic("incomplete embedded site identity asset")
		}
	}
	return identity
}

func createSiteStructuredData() string {
	organizationLogoURL := seoOrigin + seoSiteIdentity.Organization.Logo.Path
	data := map[string]any{
		"@context": "https://schema.org",
		"@graph": []any{
			map[string]any{
				"@type": "Organization",
				"@id":   seoOrigin + "/#organization",
				"name":  seoBrand,
				"url":   seoOrigin + "/",
				"logo": map[string]any{
					"@type":      "ImageObject",
					"url":        organizationLogoURL,
					"contentUrl": organizationLogoURL,
					"width":      seoSiteIdentity.Organization.Logo.Width,
					"height":     seoSiteIdentity.Organization.Logo.Height,
				},
				"description": seoSiteIdentity.Organization.Description,
				"sameAs":      []string{seoSiteIdentity.Social.Profile},
			},
			map[string]any{
				"@type":         "WebSite",
				"@id":           seoOrigin + "/#website",
				"url":           seoOrigin + "/",
				"name":          seoBrand,
				"alternateName": seoSiteIdentity.Organization.AlternateNames,
				"inLanguage":    seoLanguage,
				"publisher":     map[string]any{"@id": seoOrigin + "/#organization"},
			},
		},
	}
	encoded, err := common.Marshal(data)
	if err != nil {
		return ""
	}
	return `<script id="nexlane-site-structured-data" type="application/ld+json">` + string(encoded) + `</script>`
}

var publicPageSEOMetadataByPath = mustLoadPublicPageSEOMetadata()

func mustLoadPublicPageSEOMetadata() map[string]publicPageSEOMetadata {
	metadata := make(map[string]publicPageSEOMetadata)
	if err := json.Unmarshal(webassets.PublicSEOManifest, &metadata); err != nil {
		panic("invalid embedded public SEO manifest: " + err.Error())
	}
	orders := make(map[int]string, len(metadata))
	for path, page := range metadata {
		if !strings.HasPrefix(path, "/") || strings.TrimSpace(page.Title) == "" || strings.TrimSpace(page.Description) == "" || strings.TrimSpace(page.Keywords) == "" || strings.TrimSpace(page.Sitemap.ChangeFrequency) == "" || strings.TrimSpace(page.Sitemap.Priority) == "" || page.Sitemap.Order < 1 {
			panic("incomplete embedded public SEO metadata for " + path)
		}
		if duplicatePath, exists := orders[page.Sitemap.Order]; exists {
			panic("duplicate embedded public SEO sitemap order for " + duplicatePath + " and " + path)
		}
		orders[page.Sitemap.Order] = path
	}
	return metadata
}

var noindexPageSEOMetadataByPath = mustLoadNoindexPageSEOMetadata()

func mustLoadNoindexPageSEOMetadata() map[string]noindexPageSEOMetadata {
	metadata := make(map[string]noindexPageSEOMetadata)
	if err := json.Unmarshal(webassets.NoindexSEOManifest, &metadata); err != nil {
		panic("invalid embedded noindex SEO manifest: " + err.Error())
	}
	for path, page := range metadata {
		if !strings.HasPrefix(path, "/") || strings.TrimSpace(page.Title) == "" || strings.TrimSpace(page.Description) == "" || strings.TrimSpace(page.Keywords) == "" {
			panic("incomplete embedded noindex SEO metadata for " + path)
		}
	}
	return metadata
}

func noindexPageSEOForPath(path string) (noindexPageSEOMetadata, bool) {
	if page, ok := noindexPageSEOMetadataByPath[path]; ok {
		return page, true
	}

	longestPrefix := ""
	for candidate, page := range noindexPageSEOMetadataByPath {
		if page.IncludeSubpaths && strings.HasPrefix(path, candidate+"/") && len(candidate) > len(longestPrefix) {
			longestPrefix = candidate
		}
	}
	if longestPrefix == "" {
		return noindexPageSEOMetadata{}, false
	}
	return noindexPageSEOMetadataByPath[longestPrefix], true
}

type seoFAQItem struct {
	question string
	answer   string
}

type seoFAQTemplate struct {
	Question string `json:"question"`
	Answer   string `json:"answer"`
}

type seoCorePageDetails struct {
	Name           string `json:"name"`
	Description    string `json:"description"`
	BreadcrumbName string `json:"breadcrumbName"`
}

type seoModelDetailStructuredContent struct {
	Description string `json:"description"`
}

type seoCorePageStructuredContent struct {
	Page        seoCorePageDetails              `json:"page"`
	ModelDetail seoModelDetailStructuredContent `json:"modelDetail"`
	FAQ         []seoFAQTemplate                `json:"faq"`
	faqItems    []seoFAQItem
}

type seoDocsStep struct {
	Title       string `json:"title"`
	Description string `json:"description"`
}

type seoDocsStructuredContent struct {
	PageName         string           `json:"pageName"`
	PageDescription  string           `json:"pageDescription"`
	BreadcrumbName   string           `json:"breadcrumbName"`
	HowToName        string           `json:"howToName"`
	HowToDescription string           `json:"howToDescription"`
	Steps            []seoDocsStep    `json:"steps"`
	FAQ              []seoFAQTemplate `json:"faq"`
	faqItems         []seoFAQItem
}

type seoSolutionStructuredContent struct {
	Label    string           `json:"label"`
	Title    string           `json:"title"`
	Summary  string           `json:"summary"`
	FAQ      []seoFAQTemplate `json:"faq"`
	faqItems []seoFAQItem
}

var modelSEOFAQTemplates = mustLoadModelSEOFAQTemplates()

func mustLoadModelSEOFAQTemplates() []seoFAQTemplate {
	var templates []seoFAQTemplate
	if err := json.Unmarshal(webassets.ModelDetailFAQManifest, &templates); err != nil {
		panic("invalid embedded model detail FAQ manifest: " + err.Error())
	}
	if len(templates) == 0 {
		panic("model detail FAQ manifest must not be empty")
	}
	questions := make(map[string]struct{}, len(templates))
	for _, item := range templates {
		question := strings.TrimSpace(item.Question)
		answer := strings.TrimSpace(item.Answer)
		if question == "" || answer == "" || !strings.Contains(question, "{{modelName}}") {
			panic("incomplete embedded model detail FAQ template")
		}
		if _, exists := questions[question]; exists {
			panic("duplicate embedded model detail FAQ question: " + question)
		}
		questions[question] = struct{}{}
	}
	return templates
}

func seoFAQItemsFromTemplates(label string, templates []seoFAQTemplate) []seoFAQItem {
	if len(templates) == 0 {
		panic(label + " FAQ manifest must not be empty")
	}
	questions := make(map[string]struct{}, len(templates))
	items := make([]seoFAQItem, 0, len(templates))
	for _, template := range templates {
		question := strings.TrimSpace(template.Question)
		answer := strings.TrimSpace(template.Answer)
		if question == "" || answer == "" {
			panic("incomplete embedded " + label + " FAQ item")
		}
		if _, exists := questions[question]; exists {
			panic("duplicate embedded " + label + " FAQ question: " + question)
		}
		questions[question] = struct{}{}
		items = append(items, seoFAQItem{question: question, answer: answer})
	}
	return items
}

var corePageSEOContentByPage = mustLoadCorePageSEOContent()

func mustLoadCorePageSEOContent() map[string]seoCorePageStructuredContent {
	manifests := map[string][]byte{
		"home":     webassets.HomeStructuredContentManifest,
		"about":    webassets.AboutStructuredContentManifest,
		"pricing":  webassets.PricingStructuredContentManifest,
		"rankings": webassets.RankingsStructuredContentManifest,
	}
	contentByPage := make(map[string]seoCorePageStructuredContent, len(manifests))
	for page, manifest := range manifests {
		var content seoCorePageStructuredContent
		if err := json.Unmarshal(manifest, &content); err != nil {
			panic("invalid embedded " + page + " structured content manifest: " + err.Error())
		}
		if strings.TrimSpace(content.Page.Name) == "" || strings.TrimSpace(content.Page.Description) == "" || (page != "home" && strings.TrimSpace(content.Page.BreadcrumbName) == "") {
			panic("incomplete embedded " + page + " structured content manifest")
		}
		if page == "pricing" && strings.TrimSpace(content.ModelDetail.Description) == "" {
			panic("incomplete embedded pricing model detail structured content manifest")
		}
		if page == "about" {
			if len(content.FAQ) != 0 {
				panic("About structured content must not define an invisible FAQ")
			}
		} else {
			content.faqItems = seoFAQItemsFromTemplates(page, content.FAQ)
		}
		contentByPage[page] = content
	}
	return contentByPage
}

var docsSEOContent = mustLoadDocsSEOContent()

func mustLoadDocsSEOContent() seoDocsStructuredContent {
	var content seoDocsStructuredContent
	if err := json.Unmarshal(webassets.DocsStructuredContentManifest, &content); err != nil {
		panic("invalid embedded Docs structured content manifest: " + err.Error())
	}
	if strings.TrimSpace(content.PageName) == "" || strings.TrimSpace(content.PageDescription) == "" || strings.TrimSpace(content.BreadcrumbName) == "" || strings.TrimSpace(content.HowToName) == "" || strings.TrimSpace(content.HowToDescription) == "" || len(content.Steps) == 0 {
		panic("incomplete embedded Docs structured content manifest")
	}
	stepTitles := make(map[string]struct{}, len(content.Steps))
	for _, step := range content.Steps {
		title := strings.TrimSpace(step.Title)
		if title == "" || strings.TrimSpace(step.Description) == "" {
			panic("incomplete embedded Docs HowTo step")
		}
		if _, exists := stepTitles[title]; exists {
			panic("duplicate embedded Docs HowTo step: " + title)
		}
		stepTitles[title] = struct{}{}
	}
	content.faqItems = seoFAQItemsFromTemplates("Docs", content.FAQ)
	return content
}

var solutionSEOContentBySlug = mustLoadSolutionSEOContent()

func mustLoadSolutionSEOContent() map[string]seoSolutionStructuredContent {
	contentBySlug := make(map[string]seoSolutionStructuredContent)
	if err := json.Unmarshal(webassets.SolutionStructuredContentManifest, &contentBySlug); err != nil {
		panic("invalid embedded solution structured content manifest: " + err.Error())
	}
	expectedSlugs := []string{
		"openai-compatible-api",
		"llm-cost-calculator",
	}
	if len(contentBySlug) != len(expectedSlugs) {
		panic("solution structured content manifest has unexpected page count")
	}
	for _, slug := range expectedSlugs {
		content, exists := contentBySlug[slug]
		if !exists || strings.TrimSpace(content.Label) == "" || strings.TrimSpace(content.Title) == "" || strings.TrimSpace(content.Summary) == "" {
			panic("incomplete embedded solution structured content for " + slug)
		}
		content.faqItems = seoFAQItemsFromTemplates(slug, content.FAQ)
		contentBySlug[slug] = content
	}
	return contentBySlug
}

var homeSEOFAQItems = corePageSEOContentByPage["home"].faqItems
var pricingSEOFAQItems = corePageSEOContentByPage["pricing"].faqItems
var rankingsSEOFAQItems = corePageSEOContentByPage["rankings"].faqItems

func modelSEOFAQItems(modelName string) []seoFAQItem {
	items := make([]seoFAQItem, 0, len(modelSEOFAQTemplates))
	for _, item := range modelSEOFAQTemplates {
		items = append(items, seoFAQItem{
			question: strings.ReplaceAll(item.Question, "{{modelName}}", modelName),
			answer:   strings.ReplaceAll(item.Answer, "{{modelName}}", modelName),
		})
	}
	return items
}

func seoFAQMainEntity(items []seoFAQItem) []any {
	mainEntity := make([]any, 0, len(items))
	for _, item := range items {
		mainEntity = append(mainEntity, map[string]any{
			"@type": "Question",
			"name":  item.question,
			"acceptedAnswer": map[string]any{
				"@type": "Answer",
				"text":  item.answer,
			},
		})
	}
	return mainEntity
}

func homePageStructuredData() string {
	content := corePageSEOContentByPage["home"]
	data := map[string]any{
		"@context": "https://schema.org",
		"@graph": []any{
			map[string]any{
				"@type":       "WebPage",
				"@id":         seoOrigin + "/#webpage",
				"url":         seoOrigin + "/",
				"name":        content.Page.Name,
				"description": content.Page.Description,
				"inLanguage":  seoLanguage,
				"isPartOf":    map[string]any{"@id": seoOrigin + "/#website"},
			},
			map[string]any{
				"@type":      "FAQPage",
				"@id":        seoOrigin + "/#faq",
				"inLanguage": seoLanguage,
				"isPartOf":   map[string]any{"@id": seoOrigin + "/#webpage"},
				"mainEntity": seoFAQMainEntity(homeSEOFAQItems),
			},
		},
	}
	encoded, err := json.Marshal(data)
	if err != nil {
		return ""
	}
	return `<script id="nexlane-page-structured-data" type="application/ld+json">` + string(encoded) + `</script>`
}

func corePageStructuredData(path, pageType string, content seoCorePageStructuredContent, primaryEntity map[string]any) string {
	canonical := seoOrigin + path
	page := map[string]any{
		"@type":       pageType,
		"@id":         canonical + "#webpage",
		"url":         canonical,
		"name":        content.Page.Name,
		"description": content.Page.Description,
		"inLanguage":  seoLanguage,
		"isPartOf":    map[string]any{"@id": seoOrigin + "/#website"},
	}
	if primaryEntity != nil {
		if primaryEntityID, ok := primaryEntity["@id"].(string); ok && primaryEntityID != "" {
			page["mainEntity"] = map[string]any{"@id": primaryEntityID}
		}
	}
	graph := []any{
		page,
		map[string]any{
			"@type": "BreadcrumbList",
			"itemListElement": []any{
				map[string]any{
					"@type":    "ListItem",
					"position": 1,
					"name":     seoBrand,
					"item":     seoOrigin + "/",
				},
				map[string]any{
					"@type":    "ListItem",
					"position": 2,
					"name":     content.Page.BreadcrumbName,
					"item":     canonical,
				},
			},
		},
	}
	if primaryEntity != nil {
		graph = append(graph, primaryEntity)
	}
	if len(content.faqItems) > 0 {
		graph = append(graph, map[string]any{
			"@type":      "FAQPage",
			"inLanguage": seoLanguage,
			"mainEntity": seoFAQMainEntity(content.faqItems),
		})
	}
	data := map[string]any{
		"@context": "https://schema.org",
		"@graph":   graph,
	}
	encoded, err := json.Marshal(data)
	if err != nil {
		return ""
	}
	return `<script id="nexlane-page-structured-data" type="application/ld+json">` + string(encoded) + `</script>`
}

const maxPricingStructuredModels = 100

func encodeModelPathSegment(value string) string {
	const hex = "0123456789ABCDEF"
	var encoded strings.Builder
	for index := 0; index < len(value); index++ {
		character := value[index]
		isAlphaNumeric := character >= 'a' && character <= 'z' ||
			character >= 'A' && character <= 'Z' ||
			character >= '0' && character <= '9'
		isSafePunctuation := strings.ContainsRune("-_.!~*'()", rune(character))
		if isAlphaNumeric || isSafePunctuation {
			encoded.WriteByte(character)
			continue
		}
		encoded.WriteByte('%')
		encoded.WriteByte(hex[character>>4])
		encoded.WriteByte(hex[character&0x0f])
	}
	return encoded.String()
}

func normalizePricingCatalogModelNames(modelNames []string) []string {
	seen := make(map[string]struct{}, len(modelNames))
	normalizedNames := make([]string, 0, len(modelNames))
	for _, modelName := range modelNames {
		modelName = strings.TrimSpace(modelName)
		if modelName == "" {
			continue
		}
		if _, exists := seen[modelName]; exists {
			continue
		}
		seen[modelName] = struct{}{}
		normalizedNames = append(normalizedNames, modelName)
	}
	sort.Strings(normalizedNames)
	return normalizedNames
}

func pricingCatalogStructuredData(modelNames []string, canonical string) map[string]any {
	normalizedNames := normalizePricingCatalogModelNames(modelNames)
	if len(normalizedNames) == 0 {
		return nil
	}

	itemCount := len(normalizedNames)
	if itemCount > maxPricingStructuredModels {
		itemCount = maxPricingStructuredModels
	}
	items := make([]any, 0, itemCount)
	for index, modelName := range normalizedNames[:itemCount] {
		items = append(items, map[string]any{
			"@type":    "ListItem",
			"position": index + 1,
			"name":     modelName,
			"url":      canonical + "/" + encodeModelPathSegment(modelName),
		})
	}

	return map[string]any{
		"@type":           "ItemList",
		"@id":             canonical + "#model-catalog",
		"name":            "Available AI models",
		"numberOfItems":   len(normalizedNames),
		"isPartOf":        map[string]any{"@id": canonical + "#webpage"},
		"itemListElement": items,
	}
}

func pricingPageStructuredData(modelNames []string) string {
	canonical := seoOrigin + "/pricing"
	return corePageStructuredData(
		"/pricing",
		"CollectionPage",
		corePageSEOContentByPage["pricing"],
		pricingCatalogStructuredData(modelNames, canonical),
	)
}

func rankingsPageStructuredData() string {
	return corePageStructuredData("/rankings", "CollectionPage", corePageSEOContentByPage["rankings"], nil)
}

func aboutPageStructuredData() string {
	return corePageStructuredData("/about", "AboutPage", corePageSEOContentByPage["about"], nil)
}

func docsPageStructuredData() string {
	canonical := seoOrigin + "/docs"
	steps := make([]any, 0, len(docsSEOContent.Steps))
	for index, step := range docsSEOContent.Steps {
		steps = append(steps, map[string]any{
			"@type":    "HowToStep",
			"position": index + 1,
			"name":     step.Title,
			"text":     step.Description,
		})
	}
	data := map[string]any{
		"@context": "https://schema.org",
		"@graph": []any{
			map[string]any{
				"@type":       "WebPage",
				"@id":         canonical + "#webpage",
				"url":         canonical,
				"name":        docsSEOContent.PageName,
				"description": docsSEOContent.PageDescription,
				"inLanguage":  seoLanguage,
				"isPartOf":    map[string]any{"@id": seoOrigin + "/#website"},
				"breadcrumb":  map[string]any{"@id": canonical + "#breadcrumb"},
				"mainEntity":  map[string]any{"@id": canonical + "#quickstart"},
			},
			map[string]any{
				"@type": "BreadcrumbList",
				"@id":   canonical + "#breadcrumb",
				"itemListElement": []any{
					map[string]any{"@type": "ListItem", "position": 1, "name": seoBrand, "item": seoOrigin + "/"},
					map[string]any{"@type": "ListItem", "position": 2, "name": docsSEOContent.BreadcrumbName, "item": canonical},
				},
			},
			map[string]any{
				"@type":       "HowTo",
				"@id":         canonical + "#quickstart",
				"name":        docsSEOContent.HowToName,
				"description": docsSEOContent.HowToDescription,
				"isPartOf":    map[string]any{"@id": canonical + "#webpage"},
				"step":        steps,
			},
			map[string]any{
				"@type":      "FAQPage",
				"@id":        canonical + "#faq",
				"inLanguage": seoLanguage,
				"isPartOf":   map[string]any{"@id": canonical + "#webpage"},
				"mainEntity": seoFAQMainEntity(docsSEOContent.faqItems),
			},
		},
	}
	encoded, err := json.Marshal(data)
	if err != nil {
		return ""
	}
	return pageStructuredDataPrefix + string(encoded) + pageStructuredDataSuffix
}

func solutionPageStructuredData(slug string) string {
	content, exists := solutionSEOContentBySlug[slug]
	if !exists {
		return ""
	}
	canonical := seoOrigin + "/" + slug
	data := map[string]any{
		"@context": "https://schema.org",
		"@graph": []any{
			map[string]any{
				"@type":       "WebPage",
				"@id":         canonical + "#webpage",
				"url":         canonical,
				"name":        content.Title,
				"description": content.Summary,
				"inLanguage":  seoLanguage,
				"isPartOf":    map[string]any{"@id": seoOrigin + "/#website"},
				"breadcrumb":  map[string]any{"@id": canonical + "#breadcrumb"},
			},
			map[string]any{
				"@type": "BreadcrumbList",
				"@id":   canonical + "#breadcrumb",
				"itemListElement": []any{
					map[string]any{"@type": "ListItem", "position": 1, "name": seoBrand, "item": seoOrigin + "/"},
					map[string]any{"@type": "ListItem", "position": 2, "name": content.Label, "item": canonical},
				},
			},
			map[string]any{
				"@type":      "FAQPage",
				"@id":        canonical + "#faq",
				"inLanguage": seoLanguage,
				"isPartOf":   map[string]any{"@id": canonical + "#webpage"},
				"mainEntity": seoFAQMainEntity(content.faqItems),
			},
		},
	}
	encoded, err := json.Marshal(data)
	if err != nil {
		return ""
	}
	return pageStructuredDataPrefix + string(encoded) + pageStructuredDataSuffix
}

var seoPageStructuredData = map[string]string{
	"/":                      homePageStructuredData(),
	"/about":                 aboutPageStructuredData(),
	"/pricing":               pricingPageStructuredData(nil),
	"/rankings":              rankingsPageStructuredData(),
	"/docs":                  docsPageStructuredData(),
	"/openai-compatible-api": solutionPageStructuredData("openai-compatible-api"),
	"/llm-cost-calculator":   solutionPageStructuredData("llm-cost-calculator"),
}

const (
	pageStructuredDataPrefix = `<script id="nexlane-page-structured-data" type="application/ld+json">`
	pageStructuredDataSuffix = `</script>`
)

func linkPageStructuredDataGraph(script, canonical string) string {
	encoded, ok := strings.CutPrefix(script, pageStructuredDataPrefix)
	if !ok {
		return script
	}
	encoded, ok = strings.CutSuffix(encoded, pageStructuredDataSuffix)
	if !ok {
		return script
	}

	var document map[string]any
	if err := json.Unmarshal([]byte(encoded), &document); err != nil {
		return script
	}
	graph, ok := document["@graph"].([]any)
	if !ok {
		return script
	}

	pageID := canonical + "#webpage"
	breadcrumbID := canonical + "#breadcrumb"
	hasBreadcrumb := false
	hasQuickstart := false
	for _, rawNode := range graph {
		node, ok := rawNode.(map[string]any)
		if !ok {
			continue
		}
		switch node["@type"] {
		case "BreadcrumbList":
			hasBreadcrumb = true
			node["@id"] = breadcrumbID
		case "HowTo":
			hasQuickstart = true
			node["@id"] = canonical + "#quickstart"
			node["isPartOf"] = map[string]any{"@id": pageID}
		case "FAQPage":
			node["@id"] = canonical + "#faq"
			node["isPartOf"] = map[string]any{"@id": pageID}
		}
	}

	for _, rawNode := range graph {
		node, ok := rawNode.(map[string]any)
		if !ok || node["@id"] != pageID {
			continue
		}
		if hasBreadcrumb {
			node["breadcrumb"] = map[string]any{"@id": breadcrumbID}
		}
		if hasQuickstart {
			node["mainEntity"] = map[string]any{"@id": canonical + "#quickstart"}
		}
	}

	linked, err := json.Marshal(document)
	if err != nil {
		return script
	}
	return pageStructuredDataPrefix + string(linked) + pageStructuredDataSuffix
}

func currentSitemapModelNames() []string {
	if model.DB == nil {
		return nil
	}
	pricing := model.GetPricing()
	modelNames := make([]string, 0, len(pricing))
	for _, item := range pricing {
		modelNames = append(modelNames, item.ModelName)
	}
	return modelNames
}

func isIndexableLegalContent(content string) bool {
	content = strings.TrimSpace(content)
	if content == "" {
		return false
	}

	parsed, err := url.Parse(content)
	isExternalURL := err == nil && parsed.Host != "" &&
		(strings.EqualFold(parsed.Scheme, "http") || strings.EqualFold(parsed.Scheme, "https"))
	if isExternalURL {
		return false
	}
	return true
}

func currentIndexableLegalPaths() []string {
	settings := system_setting.GetLegalSettings()
	paths := make([]string, 0, 2)
	if isIndexableLegalContent(settings.PrivacyPolicy) {
		paths = append(paths, "/privacy-policy")
	}
	if isIndexableLegalContent(settings.UserAgreement) {
		paths = append(paths, "/user-agreement")
	}
	return paths
}

func isCurrentLegalPathIndexable(path string) bool {
	settings := system_setting.GetLegalSettings()
	switch normalizeSEOPath(path) {
	case "/privacy-policy":
		return isIndexableLegalContent(settings.PrivacyPolicy)
	case "/user-agreement":
		return isIndexableLegalContent(settings.UserAgreement)
	default:
		return false
	}
}

func seoModuleForPath(requestPath string) string {
	path := normalizeSEOPath(requestPath)
	switch {
	case path == "/pricing", strings.HasPrefix(path, "/pricing/"):
		return "pricing"
	case path == "/rankings":
		return "rankings"
	default:
		return ""
	}
}

func isSEOPathPublic(requestPath string, getModuleAccess seoModuleAccessLookup) bool {
	module := seoModuleForPath(requestPath)
	if module == "" {
		return true
	}
	access := getModuleAccess(module)
	return access.Enabled && !access.RequireAuth
}

func publicSitemapURLs(include func(string, publicPageSEOMetadata) bool) []sitemapURL {
	paths := make([]string, 0, len(publicPageSEOMetadataByPath))
	for path, page := range publicPageSEOMetadataByPath {
		if include(path, page) {
			paths = append(paths, path)
		}
	}
	sort.Slice(paths, func(i, j int) bool {
		left := publicPageSEOMetadataByPath[paths[i]].Sitemap.Order
		right := publicPageSEOMetadataByPath[paths[j]].Sitemap.Order
		if left == right {
			return paths[i] < paths[j]
		}
		return left < right
	})

	urls := make([]sitemapURL, 0, len(paths))
	for _, path := range paths {
		page := publicPageSEOMetadataByPath[path]
		urls = append(urls, sitemapURL{
			Location:        seoOrigin + path,
			ChangeFrequency: page.Sitemap.ChangeFrequency,
			Priority:        page.Sitemap.Priority,
		})
	}
	return urls
}

func renderSitemap(modelNames, legalPaths []string) ([]byte, error) {
	return renderSitemapWithModuleAccess(
		modelNames,
		legalPaths,
		func(string) middleware.HeaderNavModuleAccess {
			return middleware.HeaderNavModuleAccess{Enabled: true}
		},
	)
}

func renderSitemapWithModuleAccess(modelNames, legalPaths []string, getModuleAccess seoModuleAccessLookup) ([]byte, error) {
	urls := publicSitemapURLs(func(path string, page publicPageSEOMetadata) bool {
		return page.Indexable && isSEOPathPublic(path, getModuleAccess)
	})

	if isSEOPathPublic("/pricing", getModuleAccess) {
		uniqueModelNames := make(map[string]struct{}, len(modelNames))
		for _, modelName := range modelNames {
			modelName = strings.TrimSpace(modelName)
			if modelName != "" {
				uniqueModelNames[modelName] = struct{}{}
			}
		}
		sortedModelNames := make([]string, 0, len(uniqueModelNames))
		for modelName := range uniqueModelNames {
			sortedModelNames = append(sortedModelNames, modelName)
		}
		sort.Strings(sortedModelNames)
		for _, modelName := range sortedModelNames {
			urls = append(urls, sitemapURL{
				Location:        seoOrigin + "/pricing/" + encodeModelPathSegment(modelName),
				ChangeFrequency: "daily",
				Priority:        "0.7",
			})
		}
	}

	indexableLegalPaths := make(map[string]struct{}, len(legalPaths))
	for _, legalPath := range legalPaths {
		path := normalizeSEOPath(legalPath)
		if page, ok := publicPageSEOMetadataByPath[path]; ok && !page.Indexable {
			indexableLegalPaths[path] = struct{}{}
		}
	}
	for _, entry := range publicSitemapURLs(func(_ string, page publicPageSEOMetadata) bool {
		return !page.Indexable
	}) {
		path := strings.TrimPrefix(entry.Location, seoOrigin)
		if _, ok := indexableLegalPaths[path]; !ok {
			continue
		}
		urls = append(urls, entry)
	}

	document := sitemapDocument{
		XMLNS: "http://www.sitemaps.org/schemas/sitemap/0.9",
		URLs:  urls,
	}
	encoded, err := xml.MarshalIndent(document, "", "  ")
	if err != nil {
		return nil, err
	}
	return append([]byte(xml.Header), encoded...), nil
}

func sitemapHandler(getModelNames, getLegalPaths func() []string, getModuleAccess seoModuleAccessLookup) gin.HandlerFunc {
	return func(c *gin.Context) {
		sitemap, err := renderSitemapWithModuleAccess(getModelNames(), getLegalPaths(), getModuleAccess)
		if err != nil {
			c.Status(http.StatusInternalServerError)
			return
		}
		c.Header("Cache-Control", "public, max-age=300")
		c.Data(http.StatusOK, "application/xml; charset=utf-8", sitemap)
	}
}

func normalizeSEOPath(path string) string {
	path = strings.TrimSpace(path)
	if path == "" || path == "/" {
		return "/"
	}
	return strings.TrimSuffix(path, "/")
}

func formatSEOModelTokenCount(tokens int64) string {
	if tokens <= 0 {
		return ""
	}

	format := func(value float64) string {
		return strings.TrimSuffix(strconv.FormatFloat(value, 'f', 1, 64), ".0")
	}
	if tokens >= 1_000_000 {
		return format(float64(tokens)/1_000_000) + "M"
	}
	if tokens >= 1_000 {
		return format(float64(tokens)/1_000) + "K"
	}
	return strconv.FormatInt(tokens, 10)
}

func normalizeSEOModelKeywords(values []string) []string {
	keywords := make([]string, 0, 3)
	seen := make(map[string]struct{}, len(values))
	replacer := strings.NewReplacer("_", " ", "-", " ")
	for _, value := range values {
		value = strings.Join(strings.Fields(replacer.Replace(strings.ToLower(value))), " ")
		if value == "" {
			continue
		}
		if _, ok := seen[value]; ok {
			continue
		}
		seen[value] = struct{}{}
		keywords = append(keywords, value)
		if len(keywords) == 3 {
			break
		}
	}
	return keywords
}

func modelPageSEOFields(item seoModelMetadata) (string, string, string) {
	modelName := strings.TrimSpace(item.name)
	if modelName == "" {
		modelName = "AI Model"
	}
	providerName := strings.Join(strings.Fields(item.providerName), " ")
	contextWindow := formatSEOModelTokenCount(item.contextLength)
	capabilityKeywords := normalizeSEOModelKeywords(item.capabilities)
	endpointKeywords := normalizeSEOModelKeywords(item.endpointTypes)

	title := modelName + " API Pricing & Details | " + seoBrand
	if contextWindow != "" {
		title = modelName + " API Pricing & " + contextWindow + " Context | " + seoBrand
	}

	detailFacts := make([]string, 0, 2)
	if contextWindow != "" {
		detailFacts = append(detailFacts, contextWindow+"-token context")
	}
	if providerName != "" {
		detailFacts = append(detailFacts, providerName+" provider")
	}
	description := "Review " + modelName + " API pricing, context, endpoints, and capabilities for chat, agents, and production workloads."
	if len(detailFacts) > 0 {
		description = modelName + " API pricing and details: " + strings.Join(detailFacts, ", ") + ", endpoints, and capabilities for chat, agents, and production workloads."
	}

	keywords := []string{modelName + " API", modelName + " pricing"}
	if contextWindow != "" {
		keywords = append(keywords, modelName+" "+contextWindow+" context")
	}
	if providerName != "" {
		keywords = append(keywords, providerName+" model API")
	}
	for _, endpointType := range endpointKeywords {
		keywords = append(keywords, modelName+" "+endpointType+" endpoint")
	}
	for _, capability := range capabilityKeywords {
		keywords = append(keywords, capability+" model")
	}
	keywords = append(keywords, "LLM API pricing")

	return title, description, strings.Join(keywords, ", ")
}

func lookupSEOModel(modelName string) (seoModelMetadata, bool) {
	if model.DB == nil {
		return seoModelMetadata{}, false
	}
	vendorNames := make(map[int]string)
	for _, vendor := range model.GetVendors() {
		vendorNames[vendor.ID] = vendor.Name
	}
	for _, item := range model.GetPricing() {
		if item.ModelName == modelName {
			endpointTypes := make([]string, 0, len(item.SupportedEndpointTypes))
			for _, endpointType := range item.SupportedEndpointTypes {
				endpointTypes = append(endpointTypes, string(endpointType))
			}
			return seoModelMetadata{
				name:          item.ModelName,
				providerName:  vendorNames[item.VendorID],
				endpointTypes: endpointTypes,
			}, true
		}
	}
	return seoModelMetadata{}, false
}

func modelPageStructuredData(modelName, canonical string) string {
	faqItems := modelSEOFAQItems(modelName)
	pricingContent := corePageSEOContentByPage["pricing"]
	data := map[string]any{
		"@context": "https://schema.org",
		"@graph": []any{
			map[string]any{
				"@type":       "WebPage",
				"@id":         canonical + "#webpage",
				"url":         canonical,
				"name":        modelName,
				"description": pricingContent.ModelDetail.Description,
				"inLanguage":  seoLanguage,
				"isPartOf":    map[string]any{"@id": seoOrigin + "/#website"},
				"breadcrumb":  map[string]any{"@id": canonical + "#breadcrumb"},
			},
			map[string]any{
				"@type": "BreadcrumbList",
				"@id":   canonical + "#breadcrumb",
				"itemListElement": []any{
					map[string]any{"@type": "ListItem", "position": 1, "name": seoBrand, "item": seoOrigin + "/"},
					map[string]any{"@type": "ListItem", "position": 2, "name": pricingContent.Page.BreadcrumbName, "item": seoOrigin + "/pricing"},
					map[string]any{"@type": "ListItem", "position": 3, "name": modelName, "item": canonical},
				},
			},
			map[string]any{
				"@type":      "FAQPage",
				"@id":        canonical + "#faq",
				"inLanguage": seoLanguage,
				"isPartOf":   map[string]any{"@id": canonical + "#webpage"},
				"mainEntity": seoFAQMainEntity(faqItems),
			},
		},
	}
	encoded, err := json.Marshal(data)
	if err != nil {
		return ""
	}
	return `<script id="nexlane-page-structured-data" type="application/ld+json">` + string(encoded) + `</script>`
}

func legalPageStructuredData(path, title, description, canonical string) string {
	name := strings.TrimSuffix(title, " | "+seoBrand)
	data := map[string]any{
		"@context": "https://schema.org",
		"@graph": []any{
			map[string]any{
				"@type":       "WebPage",
				"@id":         canonical + "#webpage",
				"url":         canonical,
				"name":        name,
				"description": description,
				"inLanguage":  seoLanguage,
				"isPartOf":    map[string]any{"@id": seoOrigin + "/#website"},
				"breadcrumb":  map[string]any{"@id": canonical + "#breadcrumb"},
			},
			map[string]any{
				"@type": "BreadcrumbList",
				"@id":   canonical + "#breadcrumb",
				"itemListElement": []any{
					map[string]any{"@type": "ListItem", "position": 1, "name": seoBrand, "item": seoOrigin + "/"},
					map[string]any{"@type": "ListItem", "position": 2, "name": name, "item": seoOrigin + path},
				},
			},
		},
	}
	encoded, err := json.Marshal(data)
	if err != nil {
		return ""
	}
	return `<script id="nexlane-page-structured-data" type="application/ld+json">` + string(encoded) + `</script>`
}

func seoMetadataForPath(requestPath string) routeSEOMetadata {
	metadata := seoMetadataForPathWithLookups(requestPath, lookupSEOModel, isCurrentLegalPathIndexable)
	if normalizeSEOPath(requestPath) == "/pricing" {
		metadata.structuredData = linkPageStructuredDataGraph(
			pricingPageStructuredData(currentSitemapModelNames()),
			metadata.canonical,
		)
	}
	return applySEOModuleAccess(requestPath, metadata, middleware.GetHeaderNavModuleAccess)
}

func seoMetadataForPathWithModelLookup(requestPath string, findModel seoModelLookup) routeSEOMetadata {
	return seoMetadataForPathWithLookups(requestPath, findModel, func(string) bool { return false })
}

func seoMetadataForPathWithLookups(requestPath string, findModel seoModelLookup, isLegalIndexable seoLegalLookup) routeSEOMetadata {
	path := normalizeSEOPath(requestPath)
	metadata := routeSEOMetadata{
		title:       "Page Not Found | " + seoBrand,
		description: "The requested page could not be found. Return to " + seoBrand + " model pricing, API documentation, or the homepage.",
		keywords:    seoBrand + " page not found, 404 page",
		robots:      "noindex, nofollow",
		notFound:    true,
	}
	if isKnownFrontendPath(path) && path != "/404" {
		metadata.title = "Account & Developer Console | " + seoBrand
		metadata.description = "Manage " + seoBrand + " API keys, usage, billing, models, and account settings."
		metadata.keywords = seoBrand + " developer console, API account"
		metadata.canonical = seoOrigin + path
		metadata.notFound = false
	}
	if page, ok := noindexPageSEOForPath(path); ok {
		metadata.title = page.Title + " | " + seoBrand
		metadata.description = page.Description
		metadata.keywords = page.Keywords
		metadata.canonical = seoOrigin + path
		metadata.robots = "noindex, nofollow"
		metadata.notFound = false
	}

	if page, ok := publicPageSEOMetadataByPath[path]; ok {
		if path == "/" {
			metadata.title = seoBrand + " | " + page.Title
		} else {
			metadata.title = page.Title + " | " + seoBrand
		}
		metadata.description = page.Description
		metadata.keywords = page.Keywords
		metadata.canonical = seoOrigin + path
		metadata.notFound = false
		if page.Indexable {
			metadata.robots = "index, follow, max-image-preview:large"
		} else {
			metadata.robots = "noindex, nofollow"
		}
	}

	switch path {
	case "/privacy-policy":
		if isLegalIndexable(path) {
			metadata.robots = "index, follow, max-image-preview:large"
			metadata.structuredData = legalPageStructuredData(path, metadata.title, metadata.description, metadata.canonical)
		}
	case "/user-agreement":
		if isLegalIndexable(path) {
			metadata.robots = "index, follow, max-image-preview:large"
			metadata.structuredData = legalPageStructuredData(path, metadata.title, metadata.description, metadata.canonical)
		}
	default:
		if strings.HasPrefix(path, "/pricing/") {
			modelName := strings.TrimPrefix(path, "/pricing/")
			if decodedName, err := url.PathUnescape(modelName); err == nil {
				modelName = decodedName
			}
			modelName = strings.TrimSpace(modelName)
			if modelName == "" {
				modelName = "AI Model"
			}
			metadata.title = "Model Not Found | " + seoBrand
			metadata.description = "Browse the current " + seoBrand + " model catalog for available model IDs, API pricing, endpoints, and capabilities."
			metadata.keywords = seoBrand + " model catalog, AI model pricing, API model IDs"
			metadata.robots = "noindex, nofollow"
			metadata.canonical = seoOrigin + "/pricing"
			metadata.notFound = true

			if foundModel, ok := findModel(modelName); ok {
				modelName = foundModel.name
				metadata.title, metadata.description, metadata.keywords = modelPageSEOFields(foundModel)
				metadata.canonical = seoOrigin + "/pricing/" + encodeModelPathSegment(modelName)
				metadata.robots = "index, follow, max-image-preview:large"
				metadata.structuredData = modelPageStructuredData(modelName, metadata.canonical)
				metadata.notFound = false
			}
		}
	}

	if metadata.structuredData == "" {
		metadata.structuredData = seoPageStructuredData[path]
	}
	if metadata.structuredData != "" {
		metadata.structuredData = linkPageStructuredDataGraph(metadata.structuredData, metadata.canonical)
	}

	return metadata
}

func applySEOModuleAccess(requestPath string, metadata routeSEOMetadata, getModuleAccess seoModuleAccessLookup) routeSEOMetadata {
	module := seoModuleForPath(requestPath)
	if module == "" {
		return metadata
	}

	access := getModuleAccess(module)
	if access.Enabled && !access.RequireAuth {
		return metadata
	}

	metadata.canonical = ""
	metadata.robots = "noindex, nofollow"
	metadata.structuredData = ""
	if !access.Enabled {
		metadata.title = "Page Not Found | " + seoBrand
		metadata.description = "The requested page is not available. Return to " + seoBrand + " API documentation or the homepage."
		metadata.keywords = seoBrand + " page not found, 404 page"
		metadata.notFound = true
		return metadata
	}

	metadata.title = "Sign In Required | " + seoBrand
	metadata.description = "Sign in to access this " + seoBrand + " page and its account-only model information."
	metadata.keywords = seoBrand + " sign in, account access"
	metadata.notFound = false
	return metadata
}

func renderSEOMetadata(metadata routeSEOMetadata) []byte {
	title := html.EscapeString(metadata.title)
	description := html.EscapeString(metadata.description)
	keywords := html.EscapeString(metadata.keywords)
	canonical := html.EscapeString(metadata.canonical)
	robots := html.EscapeString(metadata.robots)
	imageAlt := html.EscapeString(seoBrand + ": " + seoSiteIdentity.SocialImage.Alt)

	var builder strings.Builder
	builder.WriteString(seoStartMarker)
	builder.WriteString("\n    <title>" + title + "</title>")
	builder.WriteString("\n    <meta name=\"title\" content=\"" + title + "\" />")
	builder.WriteString("\n    <meta name=\"description\" content=\"" + description + "\" />")
	builder.WriteString("\n    <meta name=\"keywords\" content=\"" + keywords + "\" />")
	builder.WriteString("\n    <meta name=\"robots\" content=\"" + robots + "\" />")
	if canonical != "" {
		builder.WriteString("\n    <link rel=\"canonical\" href=\"" + canonical + "\" />")
	}
	builder.WriteString("\n    <meta property=\"og:type\" content=\"website\" />")
	builder.WriteString("\n    <meta property=\"og:site_name\" content=\"" + html.EscapeString(seoBrand) + "\" />")
	builder.WriteString("\n    <meta property=\"og:locale\" content=\"" + html.EscapeString(seoSiteIdentity.Locale) + "\" />")
	builder.WriteString("\n    <meta property=\"og:title\" content=\"" + title + "\" />")
	builder.WriteString("\n    <meta property=\"og:description\" content=\"" + description + "\" />")
	if canonical != "" {
		builder.WriteString("\n    <meta property=\"og:url\" content=\"" + canonical + "\" />")
	}
	builder.WriteString("\n    <meta property=\"og:image\" content=\"" + seoSocialImage + "\" />")
	builder.WriteString("\n    <meta property=\"og:image:secure_url\" content=\"" + seoSocialImage + "\" />")
	builder.WriteString("\n    <meta property=\"og:image:alt\" content=\"" + imageAlt + "\" />")
	builder.WriteString("\n    <meta property=\"og:image:type\" content=\"" + seoSocialImageType + "\" />")
	builder.WriteString("\n    <meta property=\"og:image:width\" content=\"" + strconv.Itoa(seoSocialImageWidth) + "\" />")
	builder.WriteString("\n    <meta property=\"og:image:height\" content=\"" + strconv.Itoa(seoSocialImageHeight) + "\" />")
	builder.WriteString("\n    <meta name=\"twitter:card\" content=\"summary_large_image\" />")
	builder.WriteString("\n    <meta name=\"twitter:site\" content=\"" + seoSocialAccount + "\" />")
	builder.WriteString("\n    <meta name=\"twitter:title\" content=\"" + title + "\" />")
	builder.WriteString("\n    <meta name=\"twitter:description\" content=\"" + description + "\" />")
	builder.WriteString("\n    <meta name=\"twitter:image\" content=\"" + seoSocialImage + "\" />")
	builder.WriteString("\n    <meta name=\"twitter:image:alt\" content=\"" + imageAlt + "\" />")
	if metadata.canonical == seoOrigin+"/" {
		builder.WriteString("\n    " + seoSiteStructuredData)
	}
	if metadata.structuredData != "" {
		builder.WriteString("\n    " + metadata.structuredData)
	}
	builder.WriteString("\n    " + seoEndMarker)
	return []byte(builder.String())
}

func applySEOMetadata(indexPage []byte, metadata routeSEOMetadata) []byte {
	start := bytes.Index(indexPage, []byte(seoStartMarker))
	end := bytes.Index(indexPage, []byte(seoEndMarker))
	if start < 0 || end < start {
		return indexPage
	}

	end += len(seoEndMarker)
	replacement := renderSEOMetadata(metadata)
	result := make([]byte, 0, len(indexPage)-end+start+len(replacement))
	result = append(result, indexPage[:start]...)
	result = append(result, replacement...)
	result = append(result, indexPage[end:]...)
	return result
}

func applyRouteSEO(indexPage []byte, requestPath string) []byte {
	return applySEOMetadata(indexPage, seoMetadataForPath(requestPath))
}

var knownFrontendPaths = map[string]struct{}{
	"/":                      {},
	"/about":                 {},
	"/docs":                  {},
	"/llm-cost-calculator":   {},
	"/openai-compatible-api": {},
	"/pricing":               {},
	"/privacy-policy":        {},
	"/rankings":              {},
	"/user-agreement":        {},
	"/forgot-password":       {},
	"/oauth":                 {},
	"/otp":                   {},
	"/register":              {},
	"/reset":                 {},
	"/sign-in":               {},
	"/sign-up":               {},
	"/setup":                 {},
	"/user/reset":            {},
	"/401":                   {},
	"/403":                   {},
	"/404":                   {},
	"/500":                   {},
	"/503":                   {},
	"/channels":              {},
	"/chat2link":             {},
	"/console":               {},
	"/dashboard":             {},
	"/keys":                  {},
	"/models":                {},
	"/playground":            {},
	"/profile":               {},
	"/redemption-codes":      {},
	"/subscriptions":         {},
	"/system-info":           {},
	"/system-settings":       {},
	"/usage-logs":            {},
	"/users":                 {},
	"/wallet":                {},
}

var knownFrontendPathPrefixes = []string{
	"/chat/",
	"/console/",
	"/dashboard/",
	"/errors/",
	"/models/",
	"/oauth/",
	"/pricing/",
	"/system-settings/",
	"/usage-logs/",
}

func isKnownFrontendPath(requestPath string) bool {
	path := normalizeSEOPath(requestPath)
	if _, ok := knownFrontendPaths[path]; ok {
		return true
	}
	for _, prefix := range knownFrontendPathPrefixes {
		if strings.HasPrefix(path, prefix) {
			return true
		}
	}
	return false
}

func frontendDocumentStatus(requestPath string, metadata routeSEOMetadata) int {
	path := normalizeSEOPath(requestPath)
	if !isKnownFrontendPath(path) || path == "/404" || metadata.notFound {
		return http.StatusNotFound
	}
	return http.StatusOK
}

func canonicalFrontendRedirectTarget(requestPath, rawQuery string) (string, bool) {
	if requestPath == "/" || !strings.HasSuffix(requestPath, "/") {
		return "", false
	}

	targetPath := strings.TrimRight(requestPath, "/")
	if targetPath == "" || !isKnownFrontendPath(targetPath) {
		return "", false
	}
	if rawQuery != "" {
		return targetPath + "?" + rawQuery, true
	}
	return targetPath, true
}

func canonicalModelRedirectTarget(requestPath, rawQuery string, metadata routeSEOMetadata) (string, bool) {
	canonicalPath, ok := strings.CutPrefix(metadata.canonical, seoOrigin)
	if !ok || !strings.HasPrefix(canonicalPath, "/pricing/") || metadata.robots == "noindex, nofollow" {
		return "", false
	}
	if requestPath == canonicalPath {
		return "", false
	}
	if rawQuery != "" {
		return canonicalPath + "?" + rawQuery, true
	}
	return canonicalPath, true
}

// retiredPublicPagePaths lists marketing pages that were removed. They keep a
// permanent redirect to the model catalog so indexed links do not 404.
var retiredPublicPagePaths = map[string]bool{
	"/roleplay-ai-api":    true,
	"/character-chat-api": true,
	"/ai-companion-api":   true,
}

func retiredPublicPageRedirectTarget(requestPath string, rawQuery string) (string, bool) {
	if !retiredPublicPagePaths[strings.TrimRight(requestPath, "/")] {
		return "", false
	}
	if rawQuery != "" {
		return "/pricing?" + rawQuery, true
	}
	return "/pricing", true
}

func frontendDocumentHandler(indexPage []byte, getMetadata func(string) routeSEOMetadata) gin.HandlerFunc {
	return func(c *gin.Context) {
		requestPath := c.Request.URL.EscapedPath()
		if target, shouldRedirect := retiredPublicPageRedirectTarget(requestPath, c.Request.URL.RawQuery); shouldRedirect {
			c.Header("Cache-Control", "no-cache")
			c.Redirect(http.StatusMovedPermanently, target)
			return
		}
		metadata := getMetadata(requestPath)
		if target, shouldRedirect := canonicalModelRedirectTarget(requestPath, c.Request.URL.RawQuery, metadata); shouldRedirect {
			c.Header("Cache-Control", "no-cache")
			c.Redirect(http.StatusPermanentRedirect, target)
			return
		}
		if target, shouldRedirect := canonicalFrontendRedirectTarget(requestPath, c.Request.URL.RawQuery); shouldRedirect {
			c.Header("Cache-Control", "no-cache")
			c.Redirect(http.StatusPermanentRedirect, target)
			return
		}

		c.Header("Cache-Control", "no-cache")
		c.Data(
			frontendDocumentStatus(requestPath, metadata),
			"text/html; charset=utf-8",
			applySEOMetadata(indexPage, metadata),
		)
	}
}

func SetWebRouter(router *gin.Engine, assets WebAssets) {
	frontendFS := common.EmbedFolder(assets.BuildFS, "web/dist")
	serveFrontendDocument := frontendDocumentHandler(assets.IndexPage, seoMetadataForPath)

	router.Use(gzip.Gzip(gzip.DefaultCompression))
	router.Use(middleware.GlobalWebRateLimit())
	router.Use(middleware.Cache())
	router.GET(
		"/sitemap.xml",
		sitemapHandler(
			currentSitemapModelNames,
			currentIndexableLegalPaths,
			middleware.GetHeaderNavModuleAccess,
		),
	)
	router.Use(static.Serve("/", frontendFS))
	router.NoRoute(func(c *gin.Context) {
		c.Set(middleware.RouteTagKey, "web")
		if strings.HasPrefix(c.Request.RequestURI, "/v1") || strings.HasPrefix(c.Request.RequestURI, "/api") || strings.HasPrefix(c.Request.RequestURI, "/assets") {
			controller.RelayNotFound(c)
			return
		}
		serveFrontendDocument(c)
	})
}
