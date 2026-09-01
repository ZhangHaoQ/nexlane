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

import { ModelDetailsLoadingState } from './model-details-loading-state'

test('keeps the model name visible while catalog details load', () => {
  const runtimeGlobal = globalThis as typeof globalThis & {
    React?: typeof React
  }
  const previousReact = runtimeGlobal.React
  runtimeGlobal.React = React

  let html: string
  try {
    html = renderToStaticMarkup(
      React.createElement(ModelDetailsLoadingState, {
        modelName: 'alpha & beta',
        detailsLabel: 'Model details',
        loadingLabel: 'Loading model details',
        breadcrumb: React.createElement(
          'nav',
          { 'aria-label': 'Breadcrumb' },
          React.createElement('a', { href: '/pricing' }, 'AI Model Pricing')
        ),
      })
    )
  } finally {
    if (previousReact) runtimeGlobal.React = previousReact
    else Reflect.deleteProperty(runtimeGlobal, 'React')
  }

  assert.equal((html.match(/<h1/g) ?? []).length, 1)
  assert.match(html, /<h1[^>]*>alpha &amp; beta<\/h1>/)
  assert.match(html, /<nav aria-label="Breadcrumb">/)
  assert.match(html, /<a href="\/pricing">AI Model Pricing<\/a>/)
  assert.doesNotMatch(html, /mb-4 h-5 w-16/)
  assert.doesNotMatch(html, /<h1[^>]*class="[^"]*sr-only/)
  assert.match(html, /break-all/)
  assert.match(html, /role="status"/)
  assert.match(html, /aria-live="polite"/)
  assert.match(html, /aria-busy="true"/)
  assert.match(html, />Loading model details<\/span>/)
})
