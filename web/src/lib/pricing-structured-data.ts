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
import {
  createCorePageStructuredData,
  type CorePageStructuredContent,
  type StructuredPageContent,
} from '@/lib/core-page-structured-data'
import pricingStructuredContent from '@/lib/pricing-structured-content.json'
import { SITE_ORIGIN } from '@/lib/site-identity'

export type PricingStructuredContent = CorePageStructuredContent & {
  modelDetail: {
    description: string
  }
}

export const PRICING_STRUCTURED_CONTENT: PricingStructuredContent =
  pricingStructuredContent
export const PRICING_FAQ_ITEMS = PRICING_STRUCTURED_CONTENT.faq
export const MAX_PRICING_STRUCTURED_MODELS = 100

export function createPricingCatalogStructuredData(
  modelNames: readonly string[]
): Record<string, unknown> | null {
  const seen = new Set<string>()
  const normalizedNames: string[] = []
  for (const modelName of modelNames) {
    const normalizedName = modelName.trim()
    if (!normalizedName || seen.has(normalizedName)) continue
    seen.add(normalizedName)
    normalizedNames.push(normalizedName)
  }
  if (normalizedNames.length === 0) return null

  const canonical = `${SITE_ORIGIN}/pricing`
  return {
    '@type': 'ItemList',
    '@id': `${canonical}#model-catalog`,
    name: 'Available AI models',
    numberOfItems: normalizedNames.length,
    isPartOf: { '@id': `${canonical}#webpage` },
    itemListElement: normalizedNames
      .slice(0, MAX_PRICING_STRUCTURED_MODELS)
      .map((modelName, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: modelName,
        url: `${canonical}/${encodeURIComponent(modelName)}`,
      })),
  }
}

export function createPricingStructuredData(
  faqItems: readonly { question: string; answer: string }[] = PRICING_FAQ_ITEMS,
  faqLanguage = 'en',
  modelNames: readonly string[] = [],
  pageContent: StructuredPageContent = PRICING_STRUCTURED_CONTENT.page
) {
  const structuredData = createCorePageStructuredData({
    path: '/pricing',
    pageType: 'CollectionPage',
    name: pageContent.name,
    description: pageContent.description,
    breadcrumbName: pageContent.breadcrumbName,
    pageLanguage: faqLanguage,
    faqItems,
    faqLanguage,
  })
  const catalog = createPricingCatalogStructuredData(modelNames)
  if (catalog) {
    const graph = structuredData['@graph'] as Array<Record<string, unknown>>
    graph[0].mainEntity = { '@id': catalog['@id'] }
    graph.push(catalog)
  }
  return structuredData
}

export const PRICING_STRUCTURED_DATA = createPricingStructuredData()
