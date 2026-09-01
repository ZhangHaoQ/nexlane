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

const docsSource = readFileSync(new URL('./index.tsx', import.meta.url), 'utf8')

describe('Docs page navigation', () => {
  test('keeps every quickstart navigation link paired with a focusable heading', () => {
    const navigationTargets = [
      ...docsSource.matchAll(/href:\s*'#([^']+)'/g),
    ].map((match) => match[1])
    const headingTargets = [
      ...docsSource.matchAll(/<h2\s+id='([^']+)'\s+tabIndex=\{-1\}/g),
    ].map((match) => match[1])

    assert.deepEqual(navigationTargets, [
      'first-request',
      'developer-workflow',
      'python-client',
      'production-checklist',
      'quickstart-faq',
    ])
    assert.deepEqual(headingTargets, navigationTargets)
    assert.match(docsSource, /aria-label='Quickstart sections'/)
    assert.match(docsSource, /QUICKSTART_SECTIONS\.map/)
    assert.match(docsSource, /overflow-x-auto/)
    assert.match(docsSource, /scroll-mt-24/)
  })
})
