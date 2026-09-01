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

import { buildStackedHistoryData } from '../stacked-history'

describe('stacked ranking history', () => {
  test('preserves bucket and series order while aggregating values', () => {
    const chart = buildStackedHistoryData(
      [
        { bucket: 'one', label: 'One', series: 'B', value: 20 },
        { bucket: 'one', label: 'One', series: 'A', value: 40 },
        { bucket: 'two', label: 'Two', series: 'A', value: 60 },
        { bucket: 'one', label: 'One', series: 'A', value: 10 },
      ],
      ['A', 'B']
    )

    assert.deepEqual(
      chart.buckets.map((bucket) => bucket.key),
      ['one', 'two']
    )
    assert.deepEqual(
      chart.buckets[0]?.segments.map((segment) => [
        segment.series,
        segment.value,
      ]),
      [
        ['A', 50],
        ['B', 20],
      ]
    )
  })

  test('uses a readable axis maximum and fixed percentage scale', () => {
    const tokenChart = buildStackedHistoryData(
      [
        { bucket: 'one', label: 'One', series: 'A', value: 800_000 },
        { bucket: 'one', label: 'One', series: 'B', value: 300_000 },
      ],
      ['A', 'B']
    )
    const shareChart = buildStackedHistoryData(
      [
        { bucket: 'one', label: 'One', series: 'A', value: 0.7 },
        { bucket: 'one', label: 'One', series: 'B', value: 0.3 },
      ],
      ['A', 'B'],
      1
    )

    assert.equal(tokenChart.maximum, 1_200_000)
    assert.deepEqual(
      tokenChart.ticks,
      [0, 300_000, 600_000, 900_000, 1_200_000]
    )
    assert.equal(shareChart.maximum, 1)
    assert.deepEqual(shareChart.ticks, [0, 0.25, 0.5, 0.75, 1])
    assert.equal(shareChart.buckets[0]?.segments[0]?.heightPercent, 70)
  })

  test('ignores invalid values and keeps newly discovered series', () => {
    const chart = buildStackedHistoryData(
      [
        { bucket: 'one', label: 'One', series: 'Unknown', value: 5 },
        { bucket: 'one', label: 'One', series: 'A', value: Number.NaN },
        { bucket: 'one', label: 'One', series: 'B', value: -1 },
      ],
      ['A']
    )

    assert.equal(chart.maximum, 6)
    assert.deepEqual(
      chart.buckets[0]?.segments.map(({ series, value }) => ({
        series,
        value,
      })),
      [{ series: 'Unknown', value: 5 }]
    )
    assert.ok(
      Math.abs((chart.buckets[0]?.segments[0]?.heightPercent ?? 0) - 83.33) <
        0.01
    )
  })
})
