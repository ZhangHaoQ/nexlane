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

const entityLinksSource = readFileSync(
  new URL('./entity-links.tsx', import.meta.url),
  'utf8'
)
const rankingsRouteSource = readFileSync(
  new URL('../../../routes/rankings/index.tsx', import.meta.url),
  'utf8'
)

describe('rankings pricing destination policy', () => {
  test('renders disabled pricing destinations as text and protects private links', () => {
    assert.match(entityLinksSource, /getModuleLinkPolicy/)
    assert.match(entityLinksSource, /if \(!policy\.available\)/)
    assert.match(
      entityLinksSource,
      /rel=\{policy\.indexable \? undefined : 'nofollow'\}/
    )
  })

  test('loads rankings and pricing access together before rendering the route', () => {
    assert.match(rankingsRouteSource, /Promise\.all/)
    assert.match(rankingsRouteSource, /getFreshModuleAccess\('rankings'\)/)
    assert.match(rankingsRouteSource, /getFreshModuleAccess\('pricing'\)/)
    assert.match(
      rankingsRouteSource,
      /<Rankings pricingAccess=\{pricingAccess\}/
    )
  })
})
