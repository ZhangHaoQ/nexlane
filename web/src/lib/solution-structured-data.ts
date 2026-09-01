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
import { SITE_BRAND, SITE_LANGUAGE, SITE_ORIGIN } from './site-identity'
import solutionStructuredContent from './solution-structured-content.json'

export type SolutionSlug =
  | 'roleplay-ai-api'
  | 'character-chat-api'
  | 'ai-companion-api'
  | 'openai-compatible-api'
  | 'llm-cost-calculator'

export type SolutionStructuredContent = {
  label: string
  title: string
  summary: string
  faq: Array<{ question: string; answer: string }>
}

export const SOLUTION_STRUCTURED_CONTENT: Record<
  SolutionSlug,
  SolutionStructuredContent
> = solutionStructuredContent

export function createSolutionStructuredData(slug: SolutionSlug) {
  const content = SOLUTION_STRUCTURED_CONTENT[slug]
  const canonical = `${SITE_ORIGIN}/${slug}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: content.title,
        description: content.summary,
        inLanguage: SITE_LANGUAGE,
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        breadcrumb: { '@id': `${canonical}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: SITE_BRAND,
            item: `${SITE_ORIGIN}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: content.label,
            item: canonical,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        inLanguage: SITE_LANGUAGE,
        isPartOf: { '@id': `${canonical}#webpage` },
        mainEntity: content.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  }
}
