// Package webassets exposes source assets that must be shared with the Go web
// router without adding a runtime file read or an HTTP request.
package webassets

import _ "embed"

// SiteIdentityManifest is the canonical domain, brand, social profile, and
// public image metadata source shared by every SEO rendering layer.
//
//go:embed src/lib/site-identity.json
var SiteIdentityManifest []byte

// PublicSEOManifest is the canonical metadata source shared by the frontend
// document updater and the server-rendered HTML shell.
//
//go:embed src/lib/seo-public-pages.json
var PublicSEOManifest []byte

// NoindexSEOManifest is the canonical metadata source for account, console,
// setup, and error pages that need distinct document identity without being
// eligible for search indexing.
//
//go:embed src/lib/seo-noindex-pages.json
var NoindexSEOManifest []byte

// ModelDetailFAQManifest is the canonical model-detail FAQ copy shared by the
// visible frontend guide and the server-rendered JSON-LD graph.
//
//go:embed src/lib/model-detail-faq.json
var ModelDetailFAQManifest []byte

// HomeStructuredContentManifest is the canonical home page and FAQ copy shared
// by the visible frontend guide and the server-rendered JSON-LD graph.
//
//go:embed src/lib/home-structured-content.json
var HomeStructuredContentManifest []byte

// AboutStructuredContentManifest is the canonical About page copy shared by
// the frontend and server-rendered JSON-LD graph.
//
//go:embed src/lib/about-structured-content.json
var AboutStructuredContentManifest []byte

// PricingStructuredContentManifest is the canonical pricing page and FAQ copy
// shared by the visible frontend guide and server-rendered JSON-LD graph.
//
//go:embed src/lib/pricing-structured-content.json
var PricingStructuredContentManifest []byte

// RankingsStructuredContentManifest is the canonical rankings page and FAQ
// copy shared by the visible frontend guide and server-rendered JSON-LD graph.
//
//go:embed src/lib/rankings-structured-content.json
var RankingsStructuredContentManifest []byte

// DocsStructuredContentManifest is the canonical Docs page HowTo and FAQ copy
// shared by the visible frontend guide and the server-rendered JSON-LD graph.
//
//go:embed src/lib/docs-structured-content.json
var DocsStructuredContentManifest []byte

// SolutionStructuredContentManifest is the canonical title, summary, and FAQ
// copy shared by the three visible solution guides and server JSON-LD graphs.
//
//go:embed src/lib/solution-structured-content.json
var SolutionStructuredContentManifest []byte
