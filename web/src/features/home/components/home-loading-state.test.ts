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
import { test } from 'node:test'

import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { HomeLoadingState } from './home-loading-state'

test('keeps the English home identity visible while optional content loads', () => {
  const runtimeGlobal = globalThis as typeof globalThis & {
    React?: typeof React
  }
  const previousReact = runtimeGlobal.React
  runtimeGlobal.React = React

  let html: string
  try {
    html = renderToStaticMarkup(
      React.createElement(HomeLoadingState, {
        heading: 'Reliable AI models. Practical API pricing.',
        intro:
          'Compare current token rates, choose the right model for each workload, and manage API keys, usage, and billing in one place.',
        loadingLabel: 'Loading home page content',
      })
    )
  } finally {
    if (previousReact) runtimeGlobal.React = previousReact
    else Reflect.deleteProperty(runtimeGlobal, 'React')
  }

  assert.equal((html.match(/<h1/g) ?? []).length, 1)
  assert.match(
    html,
    /<h1[^>]*>Reliable AI models\. Practical API pricing\.<\/h1>/
  )
  assert.match(html, /Compare current token rates/)
  assert.match(html, /role="status"/)
  assert.match(html, /aria-live="polite"/)
  assert.match(html, /aria-busy="true"/)
  assert.match(html, />Loading home page content<\/span>/)
})
