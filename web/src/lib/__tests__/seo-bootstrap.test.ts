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
import { describe, test } from 'node:test'

import { shouldActivateClientSeo } from '../seo-bootstrap'

const completeMetadata = {
  title: 'AI Model Pricing | Nexlane',
  description: 'Compare AI model pricing.',
  keywords: 'AI model pricing, LLM API pricing',
  robots: 'index, follow, max-image-preview:large',
}

describe('client SEO activation', () => {
  test('trusts matching server metadata on the first route render', () => {
    assert.equal(
      shouldActivateClientSeo('/pricing/', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: 'https://nexlanerouter.ai/pricing',
        siteName: 'Nexlane',
      }),
      false
    )
  })

  test('trusts verified model metadata during catalog hydration', () => {
    assert.equal(
      shouldActivateClientSeo('/pricing/vendor%2Froleplay-model', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: 'https://nexlanerouter.ai/pricing/vendor%2Froleplay-model',
        siteName: 'Nexlane',
      }),
      false
    )
  })

  test('trusts matching indexable legal metadata during content hydration', () => {
    assert.equal(
      shouldActivateClientSeo('/privacy-policy', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: 'https://nexlanerouter.ai/privacy-policy',
        siteName: 'Nexlane',
      }),
      false
    )
  })

  test('also trusts a matching legal noindex decision from the server', () => {
    assert.equal(
      shouldActivateClientSeo('/user-agreement', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: 'https://nexlanerouter.ai/user-agreement',
        robots: 'noindex, nofollow',
        siteName: 'Nexlane',
      }),
      false
    )
  })

  test('activates a model fallback after client navigation', () => {
    assert.equal(
      shouldActivateClientSeo('/pricing/vendor%2Froleplay-model', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: 'https://nexlanerouter.ai/pricing',
        siteName: 'Nexlane',
      }),
      true
    )
  })

  test('activates after client navigation changes the route', () => {
    assert.equal(
      shouldActivateClientSeo('/rankings', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: 'https://nexlanerouter.ai/pricing',
        siteName: 'Nexlane',
      }),
      true
    )
  })

  test('activates when persisted white-label branding differs', () => {
    assert.equal(
      shouldActivateClientSeo('/', 'Example API', {
        ...completeMetadata,
        canonicalHref: 'https://nexlanerouter.ai/',
        siteName: 'Nexlane',
      }),
      true
    )
  })

  test('repairs missing, malformed, or external canonical metadata', () => {
    assert.equal(
      shouldActivateClientSeo('/about', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: null,
        siteName: 'Nexlane',
      }),
      true
    )
    assert.equal(
      shouldActivateClientSeo('/about', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: '://broken',
        siteName: 'Nexlane',
      }),
      true
    )
    assert.equal(
      shouldActivateClientSeo('/about', 'Nexlane', {
        ...completeMetadata,
        canonicalHref: 'https://example.com/about',
        siteName: 'Nexlane',
      }),
      true
    )
  })

  test('repairs incomplete title, description, keywords, or robots tags', () => {
    for (const field of [
      'title',
      'description',
      'keywords',
      'robots',
    ] as const) {
      assert.equal(
        shouldActivateClientSeo('/docs', 'Nexlane', {
          ...completeMetadata,
          [field]: ' ',
          canonicalHref: 'https://nexlanerouter.ai/docs',
          siteName: 'Nexlane',
        }),
        true,
        field
      )
    }
  })
})
