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
import { toIntlLocale } from '@/i18n/languages'

import type { ModelHistoryPoint, RankingPeriod } from '../types'

export const RANKING_COVERAGE_LABEL_KEY =
  'Usage window: {{range}} (UTC)' as const

export function formatRankingCoverage(
  points: readonly Pick<ModelHistoryPoint, 'ts'>[],
  period: RankingPeriod,
  locale = 'en'
): string | null {
  const timestamps = points
    .map((point) => Date.parse(point.ts))
    .filter((timestamp) => Number.isFinite(timestamp))

  if (timestamps.length === 0) return null

  const start = new Date(Math.min(...timestamps))
  const end = new Date(Math.max(...timestamps))
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(period === 'today'
      ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' as const }
      : {}),
    timeZone: 'UTC',
  }
  const intlLocale = toIntlLocale(locale)
  const format = (date: Date) =>
    period === 'today'
      ? date.toLocaleString(intlLocale, options)
      : date.toLocaleDateString(intlLocale, options)
  const startLabel = format(start)
  const endLabel = format(end)

  return startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`
}
