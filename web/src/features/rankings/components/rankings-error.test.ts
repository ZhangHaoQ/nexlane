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
import { test } from 'node:test'

import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { RankingsError } from './rankings-error'

test('announces a rankings failure without including its retry action', () => {
  const html = renderRankingsError(false)
  const alertStart = html.indexOf('role="alert"')
  const alertEnd = html.indexOf('</div>', alertStart)
  const buttonStart = html.indexOf('<button')

  assert.ok(alertStart >= 0)
  assert.ok(alertEnd > alertStart)
  assert.ok(buttonStart > alertEnd)
  assert.doesNotMatch(html.slice(alertStart, alertEnd), /<button/)
  assert.match(html, /aria-atomic="true"/)
  assert.match(html, /Retry live rankings/)
})

test('exposes complete rankings retry progress', () => {
  const html = renderRankingsError(true)

  assert.match(html, /disabled=""/)
  assert.match(html, /aria-busy="true"/)
  assert.match(html, /aria-live="polite"/)
  assert.match(html, /aria-hidden="true"/)
  assert.match(html, /motion-reduce:animate-none/)
  assert.match(html, /Retrying live rankings\.\.\./)
})

test('localizes rankings retry labels in every interface language', () => {
  for (const locale of ['en', 'zh', 'zh-TW', 'fr', 'ja', 'ru', 'vi']) {
    const catalog = JSON.parse(
      readFileSync(
        new URL(`../../../i18n/locales/${locale}.json`, import.meta.url),
        'utf8'
      )
    ) as { translation?: Record<string, string> }

    assert.ok(catalog.translation?.['Retry live rankings'], locale)
    assert.ok(catalog.translation?.['Retrying live rankings...'], locale)
  }
})

function renderRankingsError(isRetrying: boolean) {
  const runtimeGlobal = globalThis as typeof globalThis & {
    React?: typeof React
  }
  const previousReact = runtimeGlobal.React
  runtimeGlobal.React = React

  try {
    return renderToStaticMarkup(
      React.createElement(RankingsError, {
        message: 'Live rankings are temporarily unavailable.',
        isRetrying,
        onRetry: () => undefined,
      })
    )
  } finally {
    if (previousReact) runtimeGlobal.React = previousReact
    else Reflect.deleteProperty(runtimeGlobal, 'React')
  }
}
