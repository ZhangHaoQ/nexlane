/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { DEFAULT_SYSTEM_NAME } from '@/lib/constants'
import noindexPages from '@/lib/seo-noindex-pages.json'
import publicPages from '@/lib/seo-public-pages.json'
import { normalizeSeoPathname, type LegalDocumentPath } from '@/lib/seo-routes'
import {
  SITE_LOCALE,
  SITE_ORIGIN,
  SITE_SOCIAL_ACCOUNT,
  SITE_SOCIAL_IMAGE_ALT,
  SITE_SOCIAL_IMAGE_HEIGHT,
  SITE_SOCIAL_IMAGE_PATH,
  SITE_SOCIAL_IMAGE_TYPE,
  SITE_SOCIAL_IMAGE_WIDTH,
} from '@/lib/site-identity'

export {
  isEnglishMarketingPath,
  isLegalDocumentPath,
  type LegalDocumentPath,
} from '@/lib/seo-routes'

export const SOCIAL_IMAGE_METADATA = {
  url: `${SITE_ORIGIN}${SITE_SOCIAL_IMAGE_PATH}`,
  type: SITE_SOCIAL_IMAGE_TYPE,
  width: SITE_SOCIAL_IMAGE_WIDTH,
  height: SITE_SOCIAL_IMAGE_HEIGHT,
} as const

export type SeoMetadata = {
  title: string
  description: string
  keywords: string
  canonical: string
  image: string
  imageAlt: string
  imageType: string
  imageWidth: number
  imageHeight: number
  locale: string
  socialAccount: string
  robots: string
  indexable: boolean
}

export type ModelSeoFacts = {
  providerName?: string
  contextLength?: number
  capabilities?: readonly string[]
  endpointTypes?: readonly string[]
}

export type ModelTerminalSeoState = 'catalog-error' | 'not-found'

type PublicPageMetadata = Omit<
  SeoMetadata,
  | 'canonical'
  | 'image'
  | 'imageAlt'
  | 'imageType'
  | 'imageWidth'
  | 'imageHeight'
  | 'locale'
  | 'socialAccount'
  | 'robots'
  | 'indexable'
> & {
  indexable?: boolean
}

type NoindexPageMetadata = PublicPageMetadata & {
  includeSubpaths?: boolean
}

const PUBLIC_PAGES = publicPages as Record<string, PublicPageMetadata>
const NOINDEX_PAGES = noindexPages as Record<string, NoindexPageMetadata>

function decodeModelName(pathname: string): string {
  const encodedName = pathname.slice('/pricing/'.length)
  if (!encodedName) return 'AI Model'

  try {
    return decodeURIComponent(encodedName)
  } catch {
    return encodedName
  }
}

function getNoindexPageMetadata(pathname: string): NoindexPageMetadata | null {
  const exactPage = NOINDEX_PAGES[pathname]
  if (exactPage) return exactPage

  const prefix = Object.keys(NOINDEX_PAGES)
    .filter(
      (candidate) =>
        NOINDEX_PAGES[candidate]?.includeSubpaths === true &&
        pathname.startsWith(`${candidate}/`)
    )
    .sort((left, right) => right.length - left.length)[0]

  return prefix ? NOINDEX_PAGES[prefix] : null
}

export function getPublicAppLinkRel(
  href: string,
  forceNofollow = false
): 'nofollow' | undefined {
  if (forceNofollow) return 'nofollow'

  const pathname = href.split(/[?#]/, 1)[0]
  if (!pathname?.startsWith('/')) return undefined

  return getNoindexPageMetadata(normalizeSeoPathname(pathname))
    ? 'nofollow'
    : undefined
}

function withBrand(
  pageTitle: string,
  brand: string,
  brandFirst = false
): string {
  if (pageTitle.startsWith(`${brand}:`)) return pageTitle
  return brandFirst ? `${brand} | ${pageTitle}` : `${pageTitle} | ${brand}`
}

function applyBrandName(value: string, brand: string): string {
  const brandedApiName = /\bAPI$/i.test(brand) ? brand : `${brand} API`

  return value
    .replaceAll(`${DEFAULT_SYSTEM_NAME} API`, brandedApiName)
    .replaceAll(DEFAULT_SYSTEM_NAME, brand)
}

const SEO_TOKEN_COUNT_FORMAT = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
})

function formatSeoTokenCount(tokens?: number): string | null {
  if (typeof tokens !== 'number' || !Number.isFinite(tokens) || tokens <= 0) {
    return null
  }

  if (tokens >= 1_000_000) {
    return `${SEO_TOKEN_COUNT_FORMAT.format(tokens / 1_000_000)}M`
  }
  if (tokens >= 1_000) {
    return `${SEO_TOKEN_COUNT_FORMAT.format(tokens / 1_000)}K`
  }
  return SEO_TOKEN_COUNT_FORMAT.format(tokens)
}

function normalizeSeoFact(value?: string): string | null {
  const normalized = value?.trim().replaceAll(/\s+/g, ' ')
  return normalized || null
}

function normalizeSeoKeywords(values?: readonly string[]): string[] {
  if (!values) return []

  const normalized = values
    .map((value) =>
      normalizeSeoFact(value.replaceAll(/[_-]+/g, ' ').toLowerCase())
    )
    .filter((value): value is string => Boolean(value))

  return [...new Set(normalized)].slice(0, 3)
}

function getModelPageMetadata(
  modelName: string,
  facts: ModelSeoFacts = {}
): PublicPageMetadata {
  const contextWindow = formatSeoTokenCount(facts.contextLength)
  const providerName = normalizeSeoFact(facts.providerName)
  const capabilityKeywords = normalizeSeoKeywords(facts.capabilities)
  const endpointKeywords = normalizeSeoKeywords(facts.endpointTypes)
  const title = contextWindow
    ? `${modelName} API Pricing & ${contextWindow} Context`
    : `${modelName} API Pricing & Details`
  const detailFacts = [
    contextWindow ? `${contextWindow}-token context` : null,
    providerName ? `${providerName} provider` : null,
  ].filter((fact): fact is string => Boolean(fact))
  const description =
    detailFacts.length > 0
      ? `${modelName} API pricing and details: ${detailFacts.join(', ')}, endpoints, and capabilities for roleplay, character chat, and long conversations.`
      : `Review ${modelName} API pricing, context, endpoints, and capabilities for roleplay, character chat, and long-form conversations.`
  const keywords = [
    `${modelName} API`,
    `${modelName} pricing`,
    contextWindow ? `${modelName} ${contextWindow} context` : null,
    providerName ? `${providerName} model API` : null,
    ...endpointKeywords.map(
      (endpointType) => `${modelName} ${endpointType} endpoint`
    ),
    ...capabilityKeywords.map((capability) => `${capability} model`),
    'roleplay model API',
    'character chat model',
  ].filter((keyword): keyword is string => Boolean(keyword))

  return {
    title,
    description,
    keywords: [...new Set(keywords)].join(', '),
  }
}

function buildSeoMetadata(
  pathname: string,
  page: PublicPageMetadata,
  brand: string,
  indexable: boolean,
  replaceDefaultBrand = true
): SeoMetadata {
  const pageTitle = replaceDefaultBrand
    ? applyBrandName(page.title, brand)
    : page.title
  const description = replaceDefaultBrand
    ? applyBrandName(page.description, brand)
    : page.description
  const keywords = replaceDefaultBrand
    ? applyBrandName(page.keywords, brand)
    : page.keywords

  return {
    title: withBrand(pageTitle, brand, pathname === '/'),
    description,
    keywords,
    canonical: pathname
      ? `${SITE_ORIGIN}${pathname === '/' ? '/' : pathname}`
      : '',
    image: SOCIAL_IMAGE_METADATA.url,
    imageAlt: `${brand}: ${SITE_SOCIAL_IMAGE_ALT}`,
    imageType: SOCIAL_IMAGE_METADATA.type,
    imageWidth: SOCIAL_IMAGE_METADATA.width,
    imageHeight: SOCIAL_IMAGE_METADATA.height,
    locale: SITE_LOCALE,
    socialAccount: SITE_SOCIAL_ACCOUNT,
    robots: indexable
      ? 'index, follow, max-image-preview:large'
      : 'noindex, nofollow',
    indexable,
  }
}

export function resolveModelSeoMetadata(
  modelName: string,
  systemName = DEFAULT_SYSTEM_NAME,
  facts: ModelSeoFacts = {}
): SeoMetadata {
  const cleanModelName = modelName.trim() || 'AI Model'
  const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
  const pathname = `/pricing/${encodeURIComponent(cleanModelName)}`

  return buildSeoMetadata(
    pathname,
    getModelPageMetadata(cleanModelName, facts),
    brand,
    true,
    false
  )
}

export function resolveModelTerminalSeoMetadata(
  state: ModelTerminalSeoState,
  systemName = DEFAULT_SYSTEM_NAME
): SeoMetadata {
  const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
  const page: PublicPageMetadata =
    state === 'catalog-error'
      ? {
          title: 'Model Catalog Temporarily Unavailable',
          description:
            'Pricing data could not be loaded. Try again before choosing a model or estimating cost.',
          keywords:
            'AI model pricing status, model catalog unavailable, LakeLM model pricing',
        }
      : {
          title: 'Model Not Found',
          description: "The model you're looking for doesn't exist.",
          keywords:
            'AI model not found, available AI models, LakeLM model pricing',
        }

  return buildSeoMetadata('/pricing', page, brand, false)
}

export function resolveLegalSeoMetadata(
  pathname: LegalDocumentPath,
  hasInlineContent: boolean,
  systemName = DEFAULT_SYSTEM_NAME
): SeoMetadata {
  const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
  const page = PUBLIC_PAGES[pathname]

  return buildSeoMetadata(pathname, page, brand, hasInlineContent)
}

export function resolveSeoMetadata(
  pathname: string,
  systemName = DEFAULT_SYSTEM_NAME
): SeoMetadata {
  const normalizedPath = normalizeSeoPathname(pathname)
  const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
  const isModelDetail = normalizedPath.startsWith('/pricing/')
  let page = PUBLIC_PAGES[normalizedPath]

  if (isModelDetail) {
    const modelName = decodeModelName(normalizedPath)
    page = { ...getModelPageMetadata(modelName), indexable: false }
  }

  const indexable = Boolean(page) && page?.indexable !== false
  const noindexPage = getNoindexPageMetadata(normalizedPath)
  const notFoundPage: PublicPageMetadata = {
    title: 'Page Not Found',
    description:
      'The requested page could not be found. Return to LakeLM model pricing, API documentation, or the homepage.',
    keywords: 'LakeLM page not found, 404 page',
  }
  const resolvedPage = page ?? noindexPage ?? notFoundPage
  let canonicalPath = normalizedPath
  if (normalizedPath.startsWith('/pricing/') && !indexable) {
    canonicalPath = '/pricing'
  } else if (!page && !noindexPage) {
    canonicalPath = ''
  }

  return buildSeoMetadata(
    canonicalPath,
    resolvedPage,
    brand,
    indexable,
    !isModelDetail
  )
}
