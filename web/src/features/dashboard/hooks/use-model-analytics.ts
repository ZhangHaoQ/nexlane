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
import { useQuery } from '@tanstack/react-query'

import { computeTimeRange } from '@/lib/time'

import { getUserQuotaDates } from '../api'
import { buildQueryParams, getDefaultDays } from '../lib'
import type { DashboardFilters, QuotaDataItem } from '../types'

export type ModelAnalyticsData = {
  /** Selected range, unix seconds. */
  range: { start: number; end: number }
  current: QuotaDataItem[]
  /** The equally long range just before the selected one. */
  previous: QuotaDataItem[]
}

/**
 * Loads the selected range and the one before it, so every figure on the
 * page can show its change against the previous period.
 */
export function useModelAnalytics(filters: DashboardFilters, isAdmin: boolean) {
  return useQuery({
    queryKey: [
      'dashboard-model-analytics',
      filters.start_timestamp?.getTime(),
      filters.end_timestamp?.getTime(),
      filters.time_granularity,
      filters.username,
      isAdmin,
    ],
    queryFn: async (): Promise<ModelAnalyticsData> => {
      const timeRange = computeTimeRange(
        getDefaultDays(filters.time_granularity),
        filters.start_timestamp,
        filters.end_timestamp
      )
      const length = timeRange.end_timestamp - timeRange.start_timestamp
      const previousRange = {
        start_timestamp: timeRange.start_timestamp - length,
        end_timestamp: timeRange.start_timestamp - 1,
      }
      const [current, previous] = await Promise.all([
        getUserQuotaDates(buildQueryParams(timeRange, filters), isAdmin),
        getUserQuotaDates(buildQueryParams(previousRange, filters), isAdmin),
      ])
      if (!current?.success) throw new Error('Failed to load usage data')
      return {
        range: {
          start: timeRange.start_timestamp,
          end: timeRange.end_timestamp,
        },
        current: current.data ?? [],
        previous: previous?.success ? (previous.data ?? []) : [],
      }
    },
    placeholderData: (prev) => prev,
  })
}
