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
import { SITE_BRAND, SITE_LANGUAGE, SITE_ORIGIN } from '@/lib/site-identity'

export type StructuredFAQItem = { question: string; answer: string }

export type CorePageStructuredContent = {
  page: {
    name: string
    description: string
    breadcrumbName: string
  }
  faq: StructuredFAQItem[]
}

export type StructuredPageContent = CorePageStructuredContent['page']

export function localizeStructuredFAQItems(
  items: readonly StructuredFAQItem[],
  translate: (value: string) => string
): StructuredFAQItem[] {
  return items.map((item) => ({
    question: translate(item.question),
    answer: translate(item.answer),
  }))
}

export function createCorePageStructuredData(options: {
  path: '/about' | '/pricing' | '/rankings'
  pageType: 'AboutPage' | 'CollectionPage'
  name: string
  description: string
  breadcrumbName: string
  pageLanguage?: string
  faqItems?: readonly StructuredFAQItem[]
  faqLanguage?: string
}) {
  const url = `${SITE_ORIGIN}${options.path}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': options.pageType,
        '@id': `${url}#webpage`,
        url,
        name: options.name,
        description: options.description,
        inLanguage: options.pageLanguage || SITE_LANGUAGE,
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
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
            name: options.breadcrumbName,
            item: url,
          },
        ],
      },
      ...(options.faqItems && options.faqItems.length > 0
        ? [
            {
              '@type': 'FAQPage',
              '@id': `${url}#faq`,
              inLanguage: options.faqLanguage || SITE_LANGUAGE,
              isPartOf: { '@id': `${url}#webpage` },
              mainEntity: options.faqItems.map((item) => ({
                '@type': 'Question',
                name: item.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: item.answer,
                },
              })),
            },
          ]
        : []),
    ],
  }
}
