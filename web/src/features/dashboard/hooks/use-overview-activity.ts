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
import { useQueries } from '@tanstack/react-query'
import { useMemo } from 'react'

import { getUserQuotaDates } from '../api'
import { addLocalDays, startOfLocalDay } from '../lib/overview-activity'
import type { QuotaDataItem } from '../types'

// The backend rejects self ranges longer than 30 * 24h. A window of 30
// calendar days is 30 days + 1h when it crosses a daylight-saving fall-back,
// so windows are 29 days; 13 of them still cover the 53-week heatmap.
const WINDOW_DAYS = 29
export const ACTIVITY_WINDOWS = 13

/**
 * The signed-in account's usage rows for roughly the last year, plus the
 * local day start of today. Rows stay hourly and per model.
 */
export function useOverviewActivity() {
  const today = useMemo(() => startOfLocalDay(Date.now() / 1000), [])
  const windows = useMemo(() => {
    const end = addLocalDays(today, 1)
    return Array.from({ length: ACTIVITY_WINDOWS }, (_, index) => ({
      start: addLocalDays(end, -WINDOW_DAYS * (index + 1)),
      // Ranges are inclusive on the backend, so stop one second short.
      end: addLocalDays(end, -WINDOW_DAYS * index) - 1,
    }))
  }, [today])

  const results = useQueries({
    queries: windows.map((window) => ({
      queryKey: ['dashboard', 'overview', 'activity', window.start, window.end],
      queryFn: async () => {
        const result = await getUserQuotaDates({
          start_timestamp: window.start,
          end_timestamp: window.end,
          default_time: 'hour',
        })
        return result.success ? (result.data ?? []) : []
      },
      staleTime: 5 * 60 * 1000,
    })),
  })

  const recentLoading = results[0]?.isLoading ?? true
  const loading = results.some((result) => result.isLoading)
  const dataKey = results.map((result) => result.dataUpdatedAt).join(',')
  const rows = useMemo<QuotaDataItem[]>(
    () => results.flatMap((result) => result.data ?? []),
    // dataKey changes exactly when any window's data does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataKey]
  )

  return { rows, today, loading, recentLoading }
}
