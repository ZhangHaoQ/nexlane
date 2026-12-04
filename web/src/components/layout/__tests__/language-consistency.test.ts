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
  '../../../features/openai-compatible-api/index.tsx',
  '../../../features/cost-calculator/index.tsx',
] as const

describe('public language and header consistency', () => {
  test('keeps marketing pages inside one English language boundary', () => {
    const rootRouteSource = readFileSync(
      new URL('../../../routes/__root.tsx', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(rootRouteSource, /PublicEnglishBoundary/)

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
      '/openai-compatible-api',
      '/llm-cost-calculator',
    ]) {
      assert.equal(isEnglishMarketingPath(pathname), true, pathname)
    }
  })

  test('uses one shared header for the public site and the console', () => {
    const publicHeaderSource = readFileSync(
      new URL('../components/public-header.tsx', import.meta.url),
      'utf8'
    )
    const headerFrameSource = readFileSync(
      new URL('../components/header.tsx', import.meta.url),
      'utf8'
    )
    const authenticatedLayoutSource = readFileSync(
      new URL('../components/authenticated-layout.tsx', import.meta.url),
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
    assert.match(publicHeaderSource, /h-\[var\(--app-header-height,3\.5rem\)\]/)
    assert.match(publicHeaderSource, /size-8 shrink-0/)
    assert.match(
      authenticatedLayoutSource,
      /<PublicHeader showSearch showConfigDrawer seamless \/>/
    )
    assert.match(publicHeaderSource, /<WorkspaceHeaderMenus/)
    assert.match(publicHeaderSource, /<Search compact \/>/)
    assert.match(headerFrameSource, /max-w-\(--workspace-max-width\)/)
    assert.match(headerFrameSource, /h-\[var\(--app-header-height,3\.5rem\)\]/)
    assert.match(themeSource, /--app-header-height:\s*3\.5rem/)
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
