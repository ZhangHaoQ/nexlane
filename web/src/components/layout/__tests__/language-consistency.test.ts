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

import { isEnglishMarketingPath } from '../../../lib/seo-routes.ts'

const publicPageSources = [
  '../../../features/home/index.tsx',
  '../../../features/about/index.tsx',
  '../../../features/docs/index.tsx',
  '../../../features/solutions/index.tsx',
  '../../../features/openai-compatible-api/index.tsx',
  '../../../features/cost-calculator/index.tsx',
] as const

describe('public navigation language consistency', () => {
  test('keeps the shared public chrome on the selected interface language', () => {
    for (const relativePath of publicPageSources) {
      const source = readFileSync(
        new URL(relativePath, import.meta.url),
        'utf8'
      )

      assert.doesNotMatch(source, /translationLanguage=['{]/, relativePath)
      assert.doesNotMatch(source, /showLanguageSwitcher:\s*false/, relativePath)
    }
  })

  test('localizes the home and About bodies with the selected interface language', () => {
    const homeTranslationSource = readFileSync(
      new URL(
        '../../../features/home/use-home-translation.ts',
        import.meta.url
      ),
      'utf8'
    )
    const aboutSource = readFileSync(
      new URL('../../../features/about/index.tsx', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(homeTranslationSource, /getFixedT/)
    assert.doesNotMatch(aboutSource, /getFixedT/)
    assert.equal(isEnglishMarketingPath('/'), false)
    assert.equal(isEnglishMarketingPath('/about'), false)
    assert.equal(isEnglishMarketingPath('/docs'), true)
  })
})
