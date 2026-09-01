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

import { shouldShowCatalogFailure } from '../lib/catalog-retry'
import { ModelDetailsTerminalState } from './model-details-terminal-state'

test('keeps a catalog failure visible while its retry is pending', () => {
  assert.equal(
    shouldShowCatalogFailure({
      hasError: false,
      isRetrying: true,
    }),
    true
  )
  assert.equal(
    shouldShowCatalogFailure({
      hasError: false,
      isRetrying: false,
    }),
    false
  )
  assert.equal(
    shouldShowCatalogFailure({
      hasError: true,
      isRetrying: false,
    }),
    true
  )
})

test('keeps terminal model states identifiable and recoverable', () => {
  const runtimeGlobal = globalThis as typeof globalThis & {
    React?: typeof React
  }
  const previousReact = runtimeGlobal.React
  runtimeGlobal.React = React

  let html: string
  try {
    html = renderToStaticMarkup(
      React.createElement(ModelDetailsTerminalState, {
        title: 'Model not found',
        description: "The model you're looking for doesn't exist.",
        breadcrumb: React.createElement(
          'nav',
          { 'aria-label': 'Breadcrumb' },
          React.createElement('a', { href: '/pricing' }, 'AI Model Pricing')
        ),
        actions: React.createElement(
          'a',
          { href: '/pricing' },
          'Back to Models'
        ),
      })
    )
  } finally {
    if (previousReact) runtimeGlobal.React = previousReact
    else Reflect.deleteProperty(runtimeGlobal, 'React')
  }

  assert.equal((html.match(/<main/g) ?? []).length, 1)
  assert.equal((html.match(/<h1/g) ?? []).length, 1)
  assert.match(html, /<h1[^>]*>Model not found<\/h1>/)
  assert.match(html, /The model you&#x27;re looking for doesn&#x27;t exist\./)
  assert.match(html, /<nav aria-label="Breadcrumb">/)
  assert.match(html, /<a href="\/pricing">AI Model Pricing<\/a>/)
  assert.match(html, /<a href="\/pricing">Back to Models<\/a>/)
  assert.match(html, /text-balance/)
  assert.match(html, /text-pretty/)
})

test('announces a terminal request failure without turning its actions into the alert', () => {
  const runtimeGlobal = globalThis as typeof globalThis & {
    React?: typeof React
  }
  const previousReact = runtimeGlobal.React
  runtimeGlobal.React = React

  let html: string
  try {
    html = renderToStaticMarkup(
      React.createElement(ModelDetailsTerminalState, {
        title: 'Model catalog temporarily unavailable',
        description: 'Pricing data could not be loaded.',
        announce: true,
        breadcrumb: React.createElement('nav', null, 'Breadcrumb'),
        actions: React.createElement('button', null, 'Retry model catalog'),
      })
    )
  } finally {
    if (previousReact) runtimeGlobal.React = previousReact
    else Reflect.deleteProperty(runtimeGlobal, 'React')
  }

  assert.match(html, /<div role="alert" aria-atomic="true">/)
  assert.doesNotMatch(html, /role="alert"[^>]*>[^<]*<button/)
  assert.match(html, /<button>Retry model catalog<\/button>/)
})
