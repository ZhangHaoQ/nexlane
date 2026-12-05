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
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createLegalStructuredData } from '../legal-structured-data'

test('creates a legal WebPage and breadcrumb graph from canonical metadata', () => {
  const result = createLegalStructuredData('/privacy-policy', 'Nexlane')
  const graph = result['@graph']

  assert.equal(result['@context'], 'https://schema.org')
  assert.equal(graph.length, 2)
  assert.deepEqual(graph[0], {
    '@type': 'WebPage',
    '@id': 'https://nexlanerouter.ai/privacy-policy#webpage',
    url: 'https://nexlanerouter.ai/privacy-policy',
    name: 'Privacy Policy',
    description:
      'Read the Nexlane privacy policy for information about account data, API requests, service operations, retention, and user choices.',
    inLanguage: 'en',
    isPartOf: { '@id': 'https://nexlanerouter.ai/#website' },
    breadcrumb: { '@id': 'https://nexlanerouter.ai/privacy-policy#breadcrumb' },
  })
  assert.deepEqual(graph[1], {
    '@type': 'BreadcrumbList',
    '@id': 'https://nexlanerouter.ai/privacy-policy#breadcrumb',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Nexlane',
        item: 'https://nexlanerouter.ai/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Privacy Policy',
        item: 'https://nexlanerouter.ai/privacy-policy',
      },
    ],
  })
})
