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
import test from 'node:test'

import { Window } from 'happy-dom'

import {
  focusPublicRouteMainContent,
  shouldFocusPublicRouteMainContent,
} from './public-route-focus-core'

test('focuses the public main landmark after route navigation', () => {
  const window = new Window({ url: 'https://example.com/docs' })
  window.document.body.innerHTML = `
    <header data-public-header></header>
    <main id="main-content" tabindex="-1"><h1>API Quickstart</h1></main>
  `

  const focused = focusPublicRouteMainContent(
    window.document as unknown as Document
  )

  assert.equal(focused, true)
  assert.equal(window.document.activeElement?.id, 'main-content')
})

test('does not move focus on routes outside the public layout', () => {
  const window = new Window({ url: 'https://example.com/dashboard' })
  window.document.body.innerHTML = `
    <button id="current-focus">Current action</button>
    <main id="main-content" tabindex="-1"></main>
  `
  const currentFocus = window.document.querySelector('#current-focus')
  assert.ok(currentFocus)
  ;(currentFocus as unknown as HTMLElement).focus()

  const focused = focusPublicRouteMainContent(
    window.document as unknown as Document
  )

  assert.equal(focused, false)
  assert.equal(window.document.activeElement?.id, 'current-focus')
})

test('only requests focus for a rendered pathname change', () => {
  assert.equal(shouldFocusPublicRouteMainContent(false), false)
  assert.equal(shouldFocusPublicRouteMainContent(true), true)
})

test('mounts pathname-based focus management at the persistent root', () => {
  const rootSource = readFileSync(
    new URL('../routes/__root.tsx', import.meta.url),
    'utf8'
  )

  assert.match(
    rootSource,
    /import \{ PublicRouteFocus \} from '@\/components\/public-route-focus'/
  )
  assert.match(rootSource, /<PublicRouteFocus \/>[\s\S]*?<Outlet \/>/)

  const focusSource = readFileSync(
    new URL('./public-route-focus.tsx', import.meta.url),
    'utf8'
  )
  assert.match(focusSource, /router\.subscribe\('onRendered'/)
  assert.match(focusSource, /event\.pathChanged/)
})
