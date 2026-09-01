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
import { PRICING_STRUCTURED_CONTENT } from '@/lib/pricing-structured-data'
import { SITE_BRAND, SITE_ORIGIN } from '@/lib/site-identity'

type ModelDetailFaqItem = {
  question: string
  answer: string
}

type ModelDetailWebPage = {
  '@type': 'WebPage'
  '@id': string
  url: string
  name: string
  description: string
  inLanguage: string
  isPartOf: { '@id': string }
  breadcrumb: { '@id': string }
}

type ModelDetailBreadcrumb = {
  '@type': 'BreadcrumbList'
  '@id': string
  itemListElement: Array<{
    '@type': 'ListItem'
    position: number
    name: string
    item: string
  }>
}

type ModelDetailFaqPage = {
  '@type': 'FAQPage'
  '@id': string
  inLanguage: string
  isPartOf: { '@id': string }
  mainEntity: Array<{
    '@type': 'Question'
    name: string
    acceptedAnswer: {
      '@type': 'Answer'
      text: string
    }
  }>
}

export function createModelDetailStructuredData(options: {
  modelName: string
  canonical: string
  description?: string
  breadcrumbName?: string
  language?: string
  faqItems: readonly ModelDetailFaqItem[]
}) {
  const description =
    options.description || PRICING_STRUCTURED_CONTENT.modelDetail.description
  const breadcrumbName =
    options.breadcrumbName || PRICING_STRUCTURED_CONTENT.page.breadcrumbName
  const language = options.language || 'en'

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${options.canonical}#webpage`,
        url: options.canonical,
        name: options.modelName,
        description,
        inLanguage: language,
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        breadcrumb: { '@id': `${options.canonical}#breadcrumb` },
      } satisfies ModelDetailWebPage,
      {
        '@type': 'BreadcrumbList',
        '@id': `${options.canonical}#breadcrumb`,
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
            name: breadcrumbName,
            item: `${SITE_ORIGIN}/pricing`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: options.modelName,
            item: options.canonical,
          },
        ],
      } satisfies ModelDetailBreadcrumb,
      {
        '@type': 'FAQPage',
        '@id': `${options.canonical}#faq`,
        inLanguage: language,
        isPartOf: { '@id': `${options.canonical}#webpage` },
        mainEntity: options.faqItems.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      } satisfies ModelDetailFaqPage,
    ] as [ModelDetailWebPage, ModelDetailBreadcrumb, ModelDetailFaqPage],
  }
}
