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
import { useMemo } from 'react'

import { useModelAnalytics } from '@/features/dashboard/hooks/use-model-analytics'
import { assignModelColors } from '@/features/dashboard/lib/model-analytics'
import type { DashboardFilters } from '@/features/dashboard/types'

import { AnalyticsKpiGrid } from './analytics-kpi-grid'
import { ModelRanking } from './model-ranking'
import { ModelUsageChart } from './model-usage-chart'

/** Usage overview: headline figures, the per-model chart and the ranking. */
export function ModelAnalyticsOverview(props: {
  filters: DashboardFilters
  isAdmin: boolean
}) {
  const query = useModelAnalytics(props.filters, props.isAdmin)
  const colors = useMemo(
    () => assignModelColors(query.data?.current ?? []),
    [query.data]
  )
  const loading = query.isFetching
  return (
    <div className='space-y-4'>
      <AnalyticsKpiGrid data={query.data} loading={loading} />
      <div className='grid grid-cols-1 gap-4 xl:grid-cols-2'>
        <ModelUsageChart data={query.data} loading={loading} colors={colors} />
        <ModelRanking data={query.data} loading={loading} colors={colors} />
      </div>
    </div>
  )
}
