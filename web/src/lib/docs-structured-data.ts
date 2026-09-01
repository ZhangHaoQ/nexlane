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
import docsStructuredContent from './docs-structured-content.json'
import { SITE_BRAND, SITE_LANGUAGE, SITE_ORIGIN } from './site-identity'

type DocsQuickstartStep = {
  title: string
  description: string
  link?: { label: string; href: string }
}

type DocsStructuredContent = {
  pageName: string
  pageDescription: string
  breadcrumbName: string
  howToName: string
  howToDescription: string
  steps: DocsQuickstartStep[]
  faq: Array<{ question: string; answer: string }>
}

export const DOCS_STRUCTURED_CONTENT: DocsStructuredContent =
  docsStructuredContent
export const DOCS_QUICKSTART_STEPS = DOCS_STRUCTURED_CONTENT.steps
export const DOCS_FAQ_ITEMS = DOCS_STRUCTURED_CONTENT.faq

export function createDocsStructuredData() {
  const canonical = `${SITE_ORIGIN}/docs`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: DOCS_STRUCTURED_CONTENT.pageName,
        description: DOCS_STRUCTURED_CONTENT.pageDescription,
        inLanguage: SITE_LANGUAGE,
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        breadcrumb: { '@id': `${canonical}#breadcrumb` },
        mainEntity: { '@id': `${canonical}#quickstart` },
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
            name: DOCS_STRUCTURED_CONTENT.breadcrumbName,
            item: canonical,
          },
        ],
      },
      {
        '@type': 'HowTo',
        '@id': `${canonical}#quickstart`,
        name: DOCS_STRUCTURED_CONTENT.howToName,
        description: DOCS_STRUCTURED_CONTENT.howToDescription,
        isPartOf: { '@id': `${canonical}#webpage` },
        step: DOCS_QUICKSTART_STEPS.map((item, index) => ({
          '@type': 'HowToStep',
          position: index + 1,
          name: item.title,
          text: item.description,
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        inLanguage: SITE_LANGUAGE,
        isPartOf: { '@id': `${canonical}#webpage` },
        mainEntity: DOCS_FAQ_ITEMS.map((item) => ({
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

export const DOCS_STRUCTURED_DATA = createDocsStructuredData()
