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

import { buildModelBreakdown } from '../../../lib/model-breakdown'

const data = [
  { model_name: 'gpt-4o', created_at: 1, count: 2, token_used: 100, quota: 50 },
  { model_name: 'claude', created_at: 1, count: 1, token_used: 900, quota: 20 },
  { model_name: 'gpt-4o', created_at: 2, count: 3, token_used: 50, quota: 40 },
]

describe('model breakdown', () => {
  test('sums every time bucket into one row per model', () => {
    const rows = buildModelBreakdown(data, 'cost')

    assert.deepEqual(
      rows.find((row) => row.model === 'gpt-4o'),
      {
        model: 'gpt-4o',
        requests: 5,
        tokens: 150,
        quota: 90,
      }
    )
  })

  test('orders the cost view by spend', () => {
    const rows = buildModelBreakdown(data, 'cost')

    assert.deepEqual(
      rows.map((row) => row.model),
      ['gpt-4o', 'claude']
    )
  })

  test('orders the usage view by tokens', () => {
    const rows = buildModelBreakdown(data, 'usage')

    assert.deepEqual(
      rows.map((row) => row.model),
      ['claude', 'gpt-4o']
    )
  })

  test('returns no rows for an empty range', () => {
    assert.deepEqual(buildModelBreakdown([], 'cost'), [])
  })
})
