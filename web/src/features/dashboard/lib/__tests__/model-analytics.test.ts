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
  buildBuckets,
  buildModelRanking,
  bucketSecondsFor,
  changePercent,
  summarizeRows,
} from '../model-analytics'

const H = 3600
const base = 1_765_000_800 // an hour boundary

const current = [
  { model_name: 'a', created_at: base, count: 2, token_used: 100, quota: 50 },
  {
    model_name: 'b',
    created_at: base + H,
    count: 1,
    token_used: 300,
    quota: 150,
  },
  {
    model_name: 'a',
    created_at: base + 2 * H,
    count: 1,
    token_used: 100,
    quota: 0,
  },
]
const previous = [
  {
    model_name: 'a',
    created_at: base - 5 * H,
    count: 1,
    token_used: 100,
    quota: 25,
  },
]

describe('model analytics', () => {
  test('sums totals and counts distinct models', () => {
    assert.deepEqual(summarizeRows(current), {
      quota: 200,
      tokens: 500,
      requests: 4,
      models: 2,
    })
  })

  test('hourly buckets cover the range including empty hours', () => {
    const buckets = buildBuckets(current, { start: base, end: base + 4 * H })
    assert.equal(bucketSecondsFor(4 * H), H)
    assert.deepEqual(
      buckets.map((b) => b.tokens),
      [100, 300, 100, 0, 0]
    )
    assert.equal(buckets[1].byModel.get('b')?.quota, 150)
  })

  test('ranking orders by metric with share and change', () => {
    const rows = buildModelRanking(current, previous, 'tokens')
    assert.deepEqual(rows, [
      { model: 'b', value: 300, share: 60, change: null },
      { model: 'a', value: 200, share: 40, change: 100 },
    ])
  })

  test('a zero baseline has no change', () => {
    assert.equal(changePercent(5, 0), null)
    assert.equal(changePercent(5, 10), -50)
  })
})
