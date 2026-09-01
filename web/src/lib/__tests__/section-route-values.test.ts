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
  DASHBOARD_DEFAULT_SECTION,
  DASHBOARD_SECTION_IDS,
} from '../../features/dashboard/sections'
import {
  MODELS_DEFAULT_SECTION,
  MODELS_SECTION_IDS,
} from '../../features/models/sections'
import {
  isUsageLogsSectionId,
  USAGE_LOGS_DEFAULT_SECTION,
  USAGE_LOGS_SECTION_IDS,
} from '../../features/usage-logs/sections'

describe('section route values', () => {
  test('keeps dashboard sections and default stable', () => {
    assert.deepEqual(DASHBOARD_SECTION_IDS, [
      'overview',
      'models',
      'flow',
      'users',
    ])
    assert.equal(DASHBOARD_DEFAULT_SECTION, 'overview')
  })

  test('keeps model sections and default stable', () => {
    assert.deepEqual(MODELS_SECTION_IDS, ['metadata', 'deployments'])
    assert.equal(MODELS_DEFAULT_SECTION, 'metadata')
  })

  test('keeps usage-log sections, guard, and default stable', () => {
    assert.deepEqual(USAGE_LOGS_SECTION_IDS, ['common', 'drawing', 'task'])
    assert.equal(USAGE_LOGS_DEFAULT_SECTION, 'common')
    assert.equal(isUsageLogsSectionId('drawing'), true)
    assert.equal(isUsageLogsSectionId('unknown'), false)
  })
})
