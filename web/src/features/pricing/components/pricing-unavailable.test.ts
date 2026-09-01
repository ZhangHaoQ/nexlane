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

import { PricingUnavailable } from './pricing-unavailable'

test('announces a pricing failure without including its retry action', () => {
  const runtimeGlobal = globalThis as typeof globalThis & {
    React?: typeof React
  }
  const previousReact = runtimeGlobal.React
  runtimeGlobal.React = React

  let html: string
  try {
    html = renderToStaticMarkup(
      React.createElement(PricingUnavailable, {
        isRetrying: false,
        onRetry: () => undefined,
      })
    )
  } finally {
    if (previousReact) runtimeGlobal.React = previousReact
    else Reflect.deleteProperty(runtimeGlobal, 'React')
  }

  const alertStart = html.indexOf('role="alert"')
  const alertEnd = html.indexOf('</div>', alertStart)
  const buttonStart = html.indexOf('<button')

  assert.ok(alertStart >= 0)
  assert.ok(alertEnd > alertStart)
  assert.ok(buttonStart > alertEnd)
  assert.doesNotMatch(html.slice(alertStart, alertEnd), /<button/)
  assert.match(html, /aria-atomic="true"/)
  assert.match(html, /Model catalog temporarily unavailable/)
  assert.match(html, /Retry model catalog/)
})
