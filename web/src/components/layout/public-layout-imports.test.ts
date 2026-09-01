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

const PUBLIC_LAYOUT_CONSUMERS = [
  '../../features/home/index.tsx',
  '../../features/about/index.tsx',
  '../../features/docs/index.tsx',
  '../../features/legal/legal-document.tsx',
  '../../features/pricing/index.tsx',
  '../../features/pricing/components/model-details.tsx',
  '../../features/rankings/index.tsx',
  '../../features/solutions/index.tsx',
] as const

const PUBLIC_READ_API_MODULES = [
  '../../features/about/api.ts',
  '../../features/home/api.ts',
  '../../features/legal/api.ts',
  '../../features/performance-metrics/api.ts',
  '../../features/pricing/api.ts',
  '../../features/rankings/api.ts',
] as const

describe('public layout bundle boundary', () => {
  test('does not pull the authenticated layout barrel into public routes', () => {
    for (const relativePath of PUBLIC_LAYOUT_CONSUMERS) {
      const source = readFileSync(
        new URL(relativePath, import.meta.url),
        'utf8'
      )

      assert.ok(
        source.includes("from '@/components/layout/components/public-layout'"),
        `${relativePath} should import PublicLayout directly`
      )
      assert.doesNotMatch(
        source,
        /from ['"]@\/components\/layout['"]/,
        `${relativePath} should not import the layout barrel`
      )
    }
  })

  test('defers public header menus until interaction or authentication', () => {
    const headerSource = readFileSync(
      new URL('./components/public-header.tsx', import.meta.url),
      'utf8'
    )
    const deferredControlsSource = readFileSync(
      new URL('../deferred-public-controls.tsx', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(
      headerSource,
      /from ['"]@\/components\/(?:language-switcher|notification-popover|profile-dropdown|theme-switch)['"]/
    )
    assert.match(
      headerSource,
      /lazy\(\(\) =>\s*import\('@\/components\/profile-dropdown'\)/
    )
    assert.match(
      headerSource,
      /lazy\(\(\) =>\s*import\('@\/components\/dialog'\)/
    )
    assert.doesNotMatch(headerSource, /from ['"]@\/components\/dialog['"]/)
    assert.match(
      deferredControlsSource,
      /lazy\(\(\) =>\s*import\('@\/components\/language-switcher'\)/
    )
    assert.match(
      deferredControlsSource,
      /lazy\(\(\) =>\s*import\('@\/components\/theme-switch'\)/
    )
    assert.match(
      deferredControlsSource,
      /lazy\(\(\) =>\s*import\('@\/components\/notification-popover'\)/
    )
  })

  test('keeps the public status and notice reads on the lightweight client', () => {
    const notificationSource = readFileSync(
      new URL('../../hooks/use-notifications.ts', import.meta.url),
      'utf8'
    )
    const statusSource = readFileSync(
      new URL('../../hooks/use-status.ts', import.meta.url),
      'utf8'
    )

    assert.match(notificationSource, /from ['"]@\/lib\/notice-api['"]/)
    assert.match(statusSource, /from ['"]@\/lib\/status-api['"]/)
    assert.doesNotMatch(notificationSource, /from ['"]@\/lib\/api['"]/)
    assert.doesNotMatch(statusSource, /from ['"]@\/lib\/api['"]/)
  })

  test('keeps public read-only feature APIs out of the Axios client', () => {
    for (const relativePath of PUBLIC_READ_API_MODULES) {
      const source = readFileSync(
        new URL(relativePath, import.meta.url),
        'utf8'
      )

      assert.match(source, /from ['"]@\/lib\/public-api['"]/)
      assert.doesNotMatch(source, /from ['"]@\/lib\/(?:api|http-client)['"]/)
    }
  })

  test('keeps the interactive motion runtime out of public page entrances', () => {
    const transitionSource = readFileSync(
      new URL('../public-page-transition.tsx', import.meta.url),
      'utf8'
    )
    const stylesSource = readFileSync(
      new URL('../../styles/index.css', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(transitionSource, /motion\/react/)
    assert.match(stylesSource, /@keyframes public-page-enter/)
    assert.match(
      stylesSource,
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.public-page-transition[\s\S]*?animation: none/
    )

    for (const relativePath of [
      '../../features/pricing/index.tsx',
      '../../features/rankings/index.tsx',
    ]) {
      const source = readFileSync(
        new URL(relativePath, import.meta.url),
        'utf8'
      )
      assert.match(source, /from ['"]@\/components\/public-page-transition['"]/)
      assert.doesNotMatch(source, /from ['"]@\/components\/page-transition['"]/)
    }
  })
})
