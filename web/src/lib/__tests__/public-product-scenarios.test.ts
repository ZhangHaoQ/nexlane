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

import {
  PUBLIC_PRODUCT_SCENARIOS,
  RANKINGS_PRODUCT_GUIDE_COPY,
} from '../public-product-scenarios'

describe('public product scenarios', () => {
  test('keeps each focused guide connected to a distinct landing page', () => {
    assert.deepEqual(
      PUBLIC_PRODUCT_SCENARIOS.map((scenario) => scenario.href),
      ['/roleplay-ai-api', '/character-chat-api', '/ai-companion-api']
    )
    assert.equal(
      new Set(PUBLIC_PRODUCT_SCENARIOS.map((scenario) => scenario.title)).size,
      PUBLIC_PRODUCT_SCENARIOS.length
    )
    assert.deepEqual(
      PUBLIC_PRODUCT_SCENARIOS.map((scenario) => scenario.linkLabel),
      ['Roleplay AI API', 'Character Chat API', 'AI Companion API']
    )
  })

  test('localizes every dynamic scenario label in each interface language', () => {
    const keys = PUBLIC_PRODUCT_SCENARIOS.flatMap((scenario) => [
      scenario.title,
      scenario.linkLabel,
      scenario.description,
      ...scenario.priorities,
    ])

    for (const language of ['en', 'zh', 'zh-TW', 'fr', 'ru', 'ja', 'vi']) {
      const locale = JSON.parse(
        readFileSync(
          new URL(`../../i18n/locales/${language}.json`, import.meta.url),
          'utf8'
        )
      ).translation as Record<string, string>

      for (const key of keys) {
        assert.ok(key in locale, `${language} is missing ${key}`)
      }
    }
  })

  test('uses the standalone guide labels on both public link surfaces', () => {
    const pricingSource = readFileSync(
      new URL('../../features/pricing/index.tsx', import.meta.url),
      'utf8'
    )
    const guideLinksSource = readFileSync(
      new URL(
        '../../components/public-product-guide-links.tsx',
        import.meta.url
      ),
      'utf8'
    )

    assert.match(pricingSource, /\{t\(scenario\.linkLabel\)\}/)
    assert.match(guideLinksSource, /\{t\(scenario\.linkLabel\)\}/)
  })

  test('localizes the rankings bridge into every interface language', () => {
    const keys = Object.values(RANKINGS_PRODUCT_GUIDE_COPY)

    for (const language of ['en', 'zh', 'zh-TW', 'fr', 'ru', 'ja', 'vi']) {
      const locale = JSON.parse(
        readFileSync(
          new URL(`../../i18n/locales/${language}.json`, import.meta.url),
          'utf8'
        )
      ).translation as Record<string, string>

      for (const key of keys) {
        assert.ok(key in locale, `${language} is missing ${key}`)
      }
    }
  })
})
