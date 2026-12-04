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
import { runInNewContext } from 'node:vm'

import { getThemePresentation, THEME_PRESENTATION } from './theme-presentation'

function attribute(tag: string, name: string) {
  return tag.match(new RegExp(`${name}=["']([^"']+)["']`))?.[1]
}

const indexHtml = readFileSync(
  new URL('../../index.html', import.meta.url),
  'utf8'
)

function runThemeBootstrap(cookie: string, systemPrefersDark: boolean) {
  const script = indexHtml.match(
    /<script id="theme-bootstrap">([\s\S]*?)<\/script>/
  )?.[1]
  assert.ok(script)

  const classes = new Set<string>()
  const themeMetas = [
    { content: '#f7f7f7', theme: 'light' },
    { content: '#000000', theme: 'dark' },
  ]
  const colorSchemeMeta = { content: 'light dark' }
  const metaApi = (meta: { content: string }) => ({
    getAttribute: (name: string) => (name === 'content' ? meta.content : null),
    setAttribute: (name: string, value: string) => {
      if (name === 'content') meta.content = value
    },
  })
  const themeMetaApis = themeMetas.map((meta) => ({
    ...metaApi(meta),
    theme: meta.theme,
  }))

  runInNewContext(script, {
    document: {
      cookie,
      documentElement: {
        classList: {
          add: (...names: string[]) =>
            names.forEach((name) => classes.add(name)),
          remove: (...names: string[]) =>
            names.forEach((name) => classes.delete(name)),
        },
      },
      querySelector: (selector: string) => {
        if (selector === 'meta[name="color-scheme"]') {
          return metaApi(colorSchemeMeta)
        }
        const theme = selector.match(/data-theme="(light|dark)"/)?.[1]
        return themeMetaApis.find((meta) => meta.theme === theme) ?? null
      },
      querySelectorAll: (selector: string) =>
        selector === 'meta[name="theme-color"]' ? themeMetaApis : [],
    },
    window: {
      matchMedia: () => ({ matches: systemPrefersDark }),
    },
  })

  return {
    classes: [...classes],
    colorScheme: colorSchemeMeta.content,
    themeColors: themeMetas.map((meta) => meta.content),
  }
}

describe('document theme presentation', () => {
  test('uses the exact light and dark canvas colors', () => {
    const css = readFileSync(
      new URL('../styles/theme.css', import.meta.url),
      'utf8'
    )

    assert.deepEqual(getThemePresentation('light'), {
      colorScheme: 'light',
      themeColor: '#f7f7f7',
    })
    assert.deepEqual(getThemePresentation('dark'), {
      colorScheme: 'dark',
      themeColor: '#000000',
    })
    assert.match(css, /--background:\s*oklch\(0\.975 0 0\);/)
    assert.match(css, /--background:\s*oklch\(0 0 0\);/)
  })

  test('provides a pre-hydration theme color for both system schemes', () => {
    const tags = indexHtml.match(/<meta\s+[^>]*name="theme-color"[^>]*>/g) ?? []

    assert.equal(tags.length, 2)
    assert.deepEqual(
      tags.map((tag) => ({
        content: attribute(tag, 'content'),
        theme: attribute(tag, 'data-theme'),
        media: attribute(tag, 'media'),
      })),
      [
        {
          content: THEME_PRESENTATION.light.themeColor,
          theme: 'light',
          media: '(prefers-color-scheme: light)',
        },
        {
          content: THEME_PRESENTATION.dark.themeColor,
          theme: 'dark',
          media: '(prefers-color-scheme: dark)',
        },
      ]
    )
    assert.match(
      indexHtml,
      /<meta\s+name="color-scheme"\s+content="light dark"\s*\/?>/
    )
  })

  test('restores a saved theme before the application starts', () => {
    assert.deepEqual(runThemeBootstrap('vite-ui-theme=dark', false), {
      classes: ['dark'],
      colorScheme: 'dark',
      themeColors: ['#000000', '#000000'],
    })
    assert.deepEqual(runThemeBootstrap('vite-ui-theme=light', true), {
      classes: ['light'],
      colorScheme: 'light',
      themeColors: ['#f7f7f7', '#f7f7f7'],
    })
  })

  test('falls back to the current system theme for system or invalid values', () => {
    assert.deepEqual(runThemeBootstrap('vite-ui-theme=system', true), {
      classes: ['dark'],
      colorScheme: 'dark',
      themeColors: ['#000000', '#000000'],
    })
    assert.deepEqual(runThemeBootstrap('vite-ui-theme=unknown', false), {
      classes: ['light'],
      colorScheme: 'light',
      themeColors: ['#f7f7f7', '#f7f7f7'],
    })
  })
})
