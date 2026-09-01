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
import type {
  CorePageStructuredContent,
  StructuredPageContent,
} from './core-page-structured-data'
import homeStructuredContent from './home-structured-content.json'
import { SITE_LANGUAGE, SITE_ORIGIN } from './site-identity'

export const HOME_STRUCTURED_CONTENT: CorePageStructuredContent =
  homeStructuredContent
export const HOME_FAQ_ITEMS = HOME_STRUCTURED_CONTENT.faq

export const HOME_USE_CASE_ITEMS = [
  {
    id: 'everyday',
    title: 'Everyday chat and content',
    description:
      'Choose practical models for chat, rewriting, extraction, summaries, and content workflows without paying for capacity the task does not need.',
    href: '/pricing',
  },
  {
    id: 'production',
    title: 'Cost-sensitive production traffic',
    description:
      'Compare token rates, context support, endpoints, and usage records before scaling customer-facing or high-volume workloads.',
    href: '/llm-cost-calculator',
  },
  {
    id: 'long-form',
    title: 'Long-form and character experiences',
    description:
      'When voice and continuity matter, compare models for roleplay, companion apps, and longer multi-turn conversations.',
    href: '/roleplay-ai-api',
  },
] as const

export const HOME_WORKFLOW_ITEMS = [
  {
    id: 'compare',
    title: 'Compare price and fit',
    description:
      'Review current input and output pricing, providers, endpoints, context, and capabilities for your workload.',
    href: '/pricing',
  },
  {
    id: 'access',
    title: 'Create an API key',
    description:
      'Set up access in the developer console and use the request format supported by your application.',
    href: '/keys',
  },
  {
    id: 'test',
    title: 'Measure real usage',
    description:
      'Send representative requests, monitor tokens and cost, and scale traffic only after the model meets your quality bar.',
    href: '/docs',
  },
] as const

export function createHomeStructuredData(
  faqItems: readonly { question: string; answer: string }[] = HOME_FAQ_ITEMS,
  language = SITE_LANGUAGE,
  pageContent: StructuredPageContent = HOME_STRUCTURED_CONTENT.page
) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${SITE_ORIGIN}/#webpage`,
        url: `${SITE_ORIGIN}/`,
        name: pageContent.name,
        description: pageContent.description,
        inLanguage: language,
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_ORIGIN}/#faq`,
        inLanguage: language,
        isPartOf: { '@id': `${SITE_ORIGIN}/#webpage` },
        mainEntity: faqItems.map((item) => ({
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

export const HOME_STRUCTURED_DATA = createHomeStructuredData()
