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

import { formatRankingCoverage, RANKING_COVERAGE_LABEL_KEY } from './coverage'

describe('ranking data coverage', () => {
  test('formats the earliest and latest valid history buckets in UTC', () => {
    const result = formatRankingCoverage(
      [
        { ts: '2026-08-30T00:00:00Z' },
        { ts: 'invalid' },
        { ts: '2026-08-24T00:00:00Z' },
        { ts: '2026-08-27T00:00:00Z' },
      ],
      'week',
      'en-US'
    )

    assert.equal(result, 'Aug 24, 2026 – Aug 30, 2026')
  })

  test('includes time for the hourly view', () => {
    const result = formatRankingCoverage(
      [{ ts: '2026-08-30T02:00:00Z' }, { ts: '2026-08-30T18:00:00Z' }],
      'today',
      'en-US'
    )

    assert.match(result ?? '', /02:00/)
    assert.match(result ?? '', /18:00/)
  })

  test('accepts the i18next Chinese language codes used by the UI', () => {
    assert.doesNotThrow(() =>
      formatRankingCoverage(
        [{ ts: '2026-08-24T00:00:00Z' }, { ts: '2026-08-30T00:00:00Z' }],
        'week',
        'zhCN'
      )
    )
    assert.match(
      formatRankingCoverage(
        [{ ts: '2026-08-24T00:00:00Z' }, { ts: '2026-08-30T00:00:00Z' }],
        'week',
        'zhTW'
      ) ?? '',
      /2026/
    )
  })

  test('returns null when history has no valid timestamps', () => {
    assert.equal(formatRankingCoverage([], 'month', 'en-US'), null)
    assert.equal(
      formatRankingCoverage([{ ts: 'not-a-date' }], 'month', 'en-US'),
      null
    )
  })

  test('localizes the visible usage-window label', () => {
    for (const language of ['en', 'zh', 'zh-TW', 'fr', 'ru', 'ja', 'vi']) {
      const locale = JSON.parse(
        readFileSync(
          new URL(`../../../i18n/locales/${language}.json`, import.meta.url),
          'utf8'
        )
      ).translation as Record<string, string>

      assert.ok(
        RANKING_COVERAGE_LABEL_KEY in locale,
        `${language} is missing ${RANKING_COVERAGE_LABEL_KEY}`
      )
    }
  })
})
