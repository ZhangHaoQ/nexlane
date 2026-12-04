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
import { describe, test } from 'node:test'

import { buildTopNavLinks } from '../use-top-nav-links'

describe('public navigation', () => {
  test('temporarily omits rankings while preserving the core product links', () => {
    const links = buildTopNavLinks({
      status: null,
      isAuthenticated: false,
      translate: (key) => key,
    })

    assert.deepEqual(
      links.map((link) => link.href),
      ['/pricing', '/playground', '/docs', '/about', '/dashboard']
    )
  })

  test('routes the legacy upstream documentation URL to Nexlane docs', () => {
    const links = buildTopNavLinks({
      status: { docs_link: 'https://docs.newapi.pro' },
      isAuthenticated: false,
      translate: (key) => key,
    })

    assert.equal(links.find((link) => link.title === 'Docs')?.href, '/docs')
  })
})
