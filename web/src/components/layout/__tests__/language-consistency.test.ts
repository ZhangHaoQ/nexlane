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

describe('public language and header consistency', () => {
  test('keeps every public surface inside the shared English language boundary', () => {
    const rootRouteSource = readFileSync(
      new URL('../../../routes/__root.tsx', import.meta.url),
      'utf8'
    )
    const layoutSource = readFileSync(
      new URL('../components/public-layout.tsx', import.meta.url),
      'utf8'
    )

    assert.match(rootRouteSource, /PublicEnglishBoundary/)
    assert.match(rootRouteSource, /isEnglishMarketingPath\(pathname\)/)
    assert.match(layoutSource, /showLanguageSwitcher=\{false\}/)

    for (const relativePath of publicPageSources) {
      const source = readFileSync(
        new URL(relativePath, import.meta.url),
        'utf8'
      )

      assert.doesNotMatch(source, /translationLanguage=['{]/, relativePath)
      assert.doesNotMatch(source, /showLanguageSwitcher:\s*false/, relativePath)
    }
  })

  test('marks every indexable public product page as English', () => {
    assert.equal(isEnglishMarketingPath('/'), true)
    assert.equal(isEnglishMarketingPath('/about'), true)
    assert.equal(isEnglishMarketingPath('/docs'), true)
    assert.equal(isEnglishMarketingPath('/pricing'), true)
    assert.equal(isEnglishMarketingPath('/pricing/example-model'), true)
    assert.equal(isEnglishMarketingPath('/rankings'), true)
  })

  test('uses one stable header frame before and after entering Console', () => {
    const publicHeaderSource = readFileSync(
      new URL('../components/public-header.tsx', import.meta.url),
      'utf8'
    )
    const appHeaderSource = readFileSync(
      new URL('../components/header.tsx', import.meta.url),
      'utf8'
    )
    const themeSource = readFileSync(
      new URL('../../../styles/theme.css', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(publicHeaderSource, /setScrolled|window\.scrollY/)
    assert.match(publicHeaderSource, /h-\[var\(--app-header-height\)\]/)
    assert.match(publicHeaderSource, /href === '\/dashboard'/)
    assert.match(publicHeaderSource, /translate\('Go to Dashboard'\)/)
    assert.match(appHeaderSource, /h-\[var\(--app-header-height\)\]/)
    assert.match(themeSource, /--app-header-height:\s*4rem/)
  })
})
