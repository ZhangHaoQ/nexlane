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
  test('keeps marketing pages inside one English language boundary', () => {
    const rootRouteSource = readFileSync(
      new URL('../../../routes/__root.tsx', import.meta.url),
      'utf8'
    )

    assert.match(rootRouteSource, /PublicEnglishBoundary/)
    assert.match(rootRouteSource, /isEnglishMarketingPath\(pathname\)/)

    for (const relativePath of publicPageSources) {
      const source = readFileSync(
        new URL(relativePath, import.meta.url),
        'utf8'
      )

      assert.doesNotMatch(source, /translationLanguage=['{]/, relativePath)
      assert.doesNotMatch(source, /showLanguageSwitcher:\s*false/, relativePath)
    }
  })

  test('marks every public product route as English', () => {
    for (const pathname of [
      '/',
      '/about',
      '/docs',
      '/pricing',
      '/pricing/example-model',
      '/rankings',
      '/roleplay-ai-api',
      '/character-chat-api',
      '/ai-companion-api',
      '/openai-compatible-api',
      '/llm-cost-calculator',
    ]) {
      assert.equal(isEnglishMarketingPath(pathname), true, pathname)
    }
  })

  test('keeps the public header on the native console frame and coordinates', () => {
    const publicHeaderSource = readFileSync(
      new URL('../components/public-header.tsx', import.meta.url),
      'utf8'
    )
    const headerFrameSource = readFileSync(
      new URL('../components/header.tsx', import.meta.url),
      'utf8'
    )
    const appHeaderSource = readFileSync(
      new URL('../components/app-header.tsx', import.meta.url),
      'utf8'
    )
    const themeSource = readFileSync(
      new URL('../../../styles/theme.css', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(publicHeaderSource, /setScrolled|window\.scrollY/)
    assert.doesNotMatch(publicHeaderSource, /availableLinks|consoleLink/)
    assert.doesNotMatch(
      publicHeaderSource,
      /!isEnglishMarketingPath\(pathname\)/
    )
    assert.match(publicHeaderSource, /h-\[var\(--app-header-height,3rem\)\]/)
    assert.match(publicHeaderSource, /size-8 shrink-0/)
    assert.match(
      publicHeaderSource,
      /absolute inset-0 hidden items-center justify-center lg:flex/
    )
    assert.match(
      appHeaderSource,
      /absolute inset-0 hidden items-center justify-center lg:flex/
    )
    assert.match(appHeaderSource, /<Search compact \/>/)
    assert.match(
      headerFrameSource,
      /relative flex h-full items-center gap-1\.5 px-2 sm:gap-2 sm:px-3/
    )
    assert.match(headerFrameSource, /h-\[var\(--app-header-height,3rem\)\]/)
    assert.match(themeSource, /--app-header-height:\s*3rem/)
  })

  test('keeps global navigation language independent of English page content', () => {
    const layoutSource = readFileSync(
      new URL('../components/public-layout.tsx', import.meta.url),
      'utf8'
    )

    assert.match(
      layoutSource,
      /<I18nextProvider i18n=\{interfaceI18n\}>\s*<PublicHeader/
    )
    assert.match(layoutSource, /useInterfaceTranslation\(\)/)
  })
})
