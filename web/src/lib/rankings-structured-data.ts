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
import rankingsStructuredContent from '@/lib/rankings-structured-content.json'
import { SITE_ORIGIN } from '@/lib/site-identity'

export const RANKINGS_STRUCTURED_CONTENT: CorePageStructuredContent =
  rankingsStructuredContent
export const RANKINGS_FAQ_ITEMS = RANKINGS_STRUCTURED_CONTENT.faq
export const MAX_RANKINGS_STRUCTURED_MODELS = 100

export type RankingsStructuredDataPeriod = 'today' | 'week' | 'month' | 'year'

const RANKING_LIST_NAMES: Record<RankingsStructuredDataPeriod, string> = {
  today: 'AI model usage ranking for today',
  week: 'AI model usage ranking for the past week',
  month: 'AI model usage ranking for the past month',
  year: 'AI model usage ranking for the past year',
}

export function createRankingsModelListStructuredData(
  modelNames: readonly string[],
  period: RankingsStructuredDataPeriod,
  language = 'en',
  name = RANKING_LIST_NAMES[period],
  modelURLsArePublic = true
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

  const canonical = `${SITE_ORIGIN}/rankings`
  return {
    '@type': 'ItemList',
    '@id': `${canonical}#model-ranking`,
    name,
    inLanguage: language,
    numberOfItems: normalizedNames.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    isPartOf: { '@id': `${canonical}#webpage` },
    itemListElement: normalizedNames
      .slice(0, MAX_RANKINGS_STRUCTURED_MODELS)
      .map((modelName, index) => {
        const entry: Record<string, unknown> = {
          '@type': 'ListItem',
          position: index + 1,
          name: modelName,
        }
        if (modelURLsArePublic) {
          entry.url = `${SITE_ORIGIN}/pricing/${encodeURIComponent(modelName)}`
        }
        return entry
      }),
  }
}

export function createRankingsStructuredData(
  faqItems: readonly {
    question: string
    answer: string
  }[] = RANKINGS_FAQ_ITEMS,
  faqLanguage = 'en',
  modelNames: readonly string[] = [],
  period: RankingsStructuredDataPeriod = 'week',
  rankingListName?: string,
  modelURLsArePublic = true,
  pageContent: StructuredPageContent = RANKINGS_STRUCTURED_CONTENT.page
) {
  const structuredData = createCorePageStructuredData({
    path: '/rankings',
    pageType: 'CollectionPage',
    name: pageContent.name,
    description: pageContent.description,
    breadcrumbName: pageContent.breadcrumbName,
    pageLanguage: faqLanguage,
    faqItems,
    faqLanguage,
  })
  const rankingList = createRankingsModelListStructuredData(
    modelNames,
    period,
    faqLanguage,
    rankingListName,
    modelURLsArePublic
  )
  if (rankingList) {
    const graph = structuredData['@graph'] as Array<Record<string, unknown>>
    graph[0].mainEntity = { '@id': rankingList['@id'] }
    graph.push(rankingList)
  }
  return structuredData
}

export const RANKINGS_STRUCTURED_DATA = createRankingsStructuredData()
