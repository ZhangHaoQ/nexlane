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

import { API_KEY_STATUS_VALUES } from '../../features/keys/search'
import { REDEMPTION_FILTER_VALUES } from '../../features/redemption-codes/search'

describe('route filter values', () => {
  test('keeps API key status query values stable', () => {
    assert.deepEqual(API_KEY_STATUS_VALUES, ['1', '2', '3', '4'])
  })

  test('keeps redemption status and virtual expiry values stable', () => {
    assert.deepEqual(REDEMPTION_FILTER_VALUES, ['1', '2', '3', 'expired'])
  })
})
