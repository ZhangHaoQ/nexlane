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

import { LegalDocumentLoadingState } from './legal-document-loading-state'

test('keeps the legal document title visible while content loads', () => {
  const runtimeGlobal = globalThis as typeof globalThis & {
    React?: typeof React
  }
  const previousReact = runtimeGlobal.React
  runtimeGlobal.React = React

  let html: string
  try {
    html = renderToStaticMarkup(
      React.createElement(LegalDocumentLoadingState, {
        title: 'Privacy Policy',
        loadingLabel: 'Loading document',
      })
    )
  } finally {
    if (previousReact) runtimeGlobal.React = previousReact
    else Reflect.deleteProperty(runtimeGlobal, 'React')
  }

  assert.equal((html.match(/<h1/g) ?? []).length, 1)
  assert.match(html, /<h1[^>]*>Privacy Policy<\/h1>/)
  assert.doesNotMatch(html, /<h1[^>]*class="[^"]*sr-only/)
  assert.match(html, /role="status"/)
  assert.match(html, /aria-live="polite"/)
  assert.match(html, /aria-busy="true"/)
  assert.match(html, />Loading document<\/span>/)
})
