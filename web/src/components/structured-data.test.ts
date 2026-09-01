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
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'

import { Window } from 'happy-dom'

import {
  shouldReplaceStructuredData,
  syncStructuredDataElement,
} from '@/lib/structured-data-lifecycle'

describe('structured data lifecycle', () => {
  test('preserves a populated server script while client data loads', () => {
    assert.equal(
      shouldReplaceStructuredData('{"@context":"https://schema.org"}', true),
      false
    )
  })

  test('writes a client fallback when no server script content exists', () => {
    assert.equal(shouldReplaceStructuredData(null, true), true)
    assert.equal(shouldReplaceStructuredData('', true), true)
    assert.equal(shouldReplaceStructuredData('   ', true), true)
  })

  test('replaces existing content after fresh page data arrives', () => {
    assert.equal(shouldReplaceStructuredData('{"stale":true}', false), true)
  })

  test('preserves server data during loading and removes it after a terminal empty result', () => {
    const window = new Window({ url: 'https://example.com/pricing/test-model' })
    const serverScript = window.document.createElement('script')
    serverScript.id = 'test-page-structured-data'
    serverScript.type = 'application/ld+json'
    serverScript.textContent = '{"source":"server"}'
    window.document.head.appendChild(serverScript)

    try {
      syncStructuredDataElement(
        window.document as unknown as Document,
        'test-page-structured-data',
        '{"source":"loading fallback"}',
        true
      )
      assert.equal(serverScript.textContent, '{"source":"server"}')

      syncStructuredDataElement(
        window.document as unknown as Document,
        'test-page-structured-data',
        null,
        false
      )
      assert.equal(
        window.document.querySelector('#test-page-structured-data'),
        null
      )

      const clientScript = syncStructuredDataElement(
        window.document as unknown as Document,
        'test-page-structured-data',
        '{"source":"verified client data"}',
        false
      )
      assert.equal(clientScript?.type, 'application/ld+json')
      assert.equal(
        clientScript?.textContent,
        '{"source":"verified client data"}'
      )
      assert.equal(clientScript?.parentElement, window.document.head)
    } finally {
      window.close()
    }
  })

  test('preserves the server pricing schema only during initial English loading', () => {
    const pricingSource = readFileSync(
      new URL('../features/pricing/index.tsx', import.meta.url),
      'utf8'
    )

    assert.match(
      pricingSource,
      /isLoading\s*&&\s*!showCatalogFailure\s*&&\s*faqLanguage === SITE_LANGUAGE/
    )
    assert.match(
      pricingSource,
      /preserveExisting=\{preserveServerStructuredData\}/
    )
    assert.doesNotMatch(pricingSource, /!isLoading\s*\?\s*\(\s*<StructuredData/)
  })

  test('preserves the server rankings schema only during initial English loading', () => {
    const rankingsSource = readFileSync(
      new URL('../features/rankings/index.tsx', import.meta.url),
      'utf8'
    )

    assert.match(
      rankingsSource,
      /rankingsQuery\.isLoading\s*&&\s*!rankingsRetry\.isRetrying\s*&&\s*faqLanguage === SITE_LANGUAGE/
    )
    assert.match(
      rankingsSource,
      /preserveExisting=\{preserveServerStructuredData\}/
    )
  })

  test('keeps about structured data only for loading and default content', () => {
    const aboutRouteSource = readFileSync(
      new URL('../routes/about/index.tsx', import.meta.url),
      'utf8'
    )
    const aboutFeatureSource = readFileSync(
      new URL('../features/about/index.tsx', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(aboutRouteSource, /ABOUT_STRUCTURED_DATA/)
    assert.match(aboutFeatureSource, /structuredLanguage === SITE_LANGUAGE/)
    assert.match(
      aboutFeatureSource,
      /if \(isLoading\)[\s\S]*data=\{structuredData\}[\s\S]*preserveExisting=\{preserveServerStructuredData\}/
    )
    assert.match(
      aboutFeatureSource,
      /if \(!hasContent\)[\s\S]*data=\{structuredData\}[\s\S]*preserveExisting=\{preserveServerStructuredData\}/
    )
    assert.equal(
      aboutFeatureSource.match(/data=\{structuredData\}/g)?.length,
      2
    )
  })

  test('preserves static English page structured data during hydration', () => {
    const docsSource = readFileSync(
      new URL('../features/docs/index.tsx', import.meta.url),
      'utf8'
    )
    const solutionsSource = readFileSync(
      new URL('../features/solutions/index.tsx', import.meta.url),
      'utf8'
    )

    assert.match(docsSource, /data=\{DOCS_STRUCTURED_DATA\}/)
    assert.match(docsSource, /preserveExisting/)
    assert.match(solutionsSource, /data=\{structuredData\}/)
    assert.match(solutionsSource, /preserveExisting/)
  })
})
