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
  buildHeatmapWeeks,
  foldDailyTotals,
  heatLevel,
  OTHER_MODELS,
  percentChange,
  startOfLocalDay,
  summarizeRange,
} from '../overview-activity'

function at(year: number, month: number, day: number, hour = 12): number {
  return Math.floor(new Date(year, month - 1, day, hour).getTime() / 1000)
}

function row(createdAt: number, model: string, quota: number, tokens = 0) {
  return {
    created_at: createdAt,
    model_name: model,
    quota,
    token_used: tokens,
    count: 1,
  }
}

// Wednesday 2 December 2026.
const today = startOfLocalDay(at(2026, 12, 2))

describe('summarizeRange', () => {
  test('rows inside the range count toward totals and the previous period toward deltas', () => {
    const rows = [
      row(at(2026, 12, 2, 9), 'glm-5', 300, 1000),
      row(at(2026, 11, 26, 9), 'glm-5', 100, 500),
      // Day before a 7-day range ending on the 2nd, so the previous period.
      row(at(2026, 11, 25, 9), 'glm-5', 50, 200),
    ]

    const summary = summarizeRange(rows, today, 7)

    assert.deepEqual(summary.totals, { quota: 400, tokens: 1500, requests: 2 })
    assert.deepEqual(summary.previous, { quota: 50, tokens: 200, requests: 1 })
    assert.equal(summary.daily.length, 7)
    assert.equal(summary.daily.at(-1)?.quota, 300)
    assert.equal(summary.daily.at(0)?.quota, 100)
  })

  test('models beyond the five highest spenders fold into the other bucket', () => {
    const models = ['a', 'b', 'c', 'd', 'e', 'f']
    const rows = models.map((model, index) =>
      row(at(2026, 12, 2, 10), model, 600 - index * 100)
    )

    const summary = summarizeRange(rows, today, 1)

    assert.deepEqual(summary.chartModels, ['a', 'b', 'c', 'd', 'e'])
    assert.equal(summary.modelDaily[0].byModel[OTHER_MODELS], 100)
    assert.equal(summary.models.length, 6)
  })

  test('a single-day range ending yesterday excludes today', () => {
    const yesterday = startOfLocalDay(at(2026, 12, 1))
    const rows = [
      row(at(2026, 12, 2, 1), 'glm-5', 10),
      row(at(2026, 12, 1, 23), 'glm-5', 20),
    ]

    const summary = summarizeRange(rows, yesterday, 1)

    assert.equal(summary.totals.quota, 20)
  })
})

describe('buildHeatmapWeeks', () => {
  test('the last column ends on today and leaves later weekdays empty', () => {
    const byDay = foldDailyTotals([row(at(2026, 12, 2, 8), 'glm-5', 42)])

    const weeks = buildHeatmapWeeks(byDay, today, 2)

    // Wednesday is weekday 3: Sunday to Wednesday filled, Thursday on empty.
    const last = weeks[1]
    assert.equal(last[3]?.dayStart, today)
    assert.equal(last[3]?.quota, 42)
    assert.deepEqual(last.slice(4), [null, null, null])
    assert.equal(
      weeks[0].every((day) => day != null),
      true
    )
  })
})

describe('heatLevel', () => {
  test('any activity shows at least the first level and the busiest day the top', () => {
    assert.equal(heatLevel(0, 100), 0)
    assert.equal(heatLevel(1, 100), 1)
    assert.equal(heatLevel(100, 100), 4)
  })
})

describe('percentChange', () => {
  test('no previous baseline gives no percentage instead of infinity', () => {
    assert.equal(percentChange(10, 0), null)
    assert.equal(percentChange(150, 100), 50)
  })
})
