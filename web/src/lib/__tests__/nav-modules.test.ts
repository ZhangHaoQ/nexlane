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

import {
  getModuleAccessFromStatus,
  getModuleLinkPolicy,
  parseHeaderNavModules,
} from '../nav-modules'

describe('public navigation module access', () => {
  test('uses public defaults when status is unavailable', () => {
    assert.deepEqual(getModuleAccessFromStatus(null, 'pricing'), {
      enabled: true,
      requireAuth: false,
    })
    assert.deepEqual(getModuleAccessFromStatus(null, 'rankings'), {
      enabled: true,
      requireAuth: false,
    })
  })

  test('preserves an explicit disabled or authenticated configuration', () => {
    const modules = parseHeaderNavModules({
      pricing: { enabled: false, requireAuth: false },
      rankings: { enabled: true, requireAuth: true },
    })

    assert.deepEqual(modules.pricing, {
      enabled: false,
      requireAuth: false,
    })
    assert.deepEqual(modules.rankings, {
      enabled: true,
      requireAuth: true,
    })
  })

  test('separates usable destinations from publicly indexable destinations', () => {
    assert.deepEqual(
      getModuleLinkPolicy({ enabled: true, requireAuth: false }),
      { available: true, indexable: true }
    )
    assert.deepEqual(
      getModuleLinkPolicy({ enabled: true, requireAuth: true }),
      { available: true, indexable: false }
    )
    assert.deepEqual(
      getModuleLinkPolicy({ enabled: false, requireAuth: false }),
      { available: false, indexable: false }
    )
  })
})
