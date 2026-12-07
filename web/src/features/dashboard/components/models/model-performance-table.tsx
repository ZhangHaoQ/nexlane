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
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { getPerfMetricsSummary } from '@/features/performance-metrics/api'
import {
  formatLatency,
  formatThroughput,
  getSuccessRateTextClass,
} from '@/features/performance-metrics/lib/format'
import { ModelHealthTrack } from '@/features/pricing/components/model-perf-badge'
import { cn } from '@/lib/utils'
import { ModelIcon } from '@/components/model-icon'
import { getModelDisplayName } from '@/lib/model-display-name'

const STAT_CARD_CLASS =
  'bg-muted/40 flex min-h-28 flex-col justify-between rounded-2xl border p-5'

function average(values: number[]): number {
  const finite = values.filter((value) => Number.isFinite(value) && value > 0)
  if (finite.length === 0) return Number.NaN
  return finite.reduce((sum, value) => sum + value, 0) / finite.length
}

/**
 * Last-24h routing health per model from the public perf summary: headline
 * averages plus a sortable-by-traffic table with each model's health track.
 */
export function ModelPerformanceTable() {
  const { t } = useTranslation()
  const perfQuery = useQuery({
    queryKey: ['perf-metrics-summary', 24],
    queryFn: () => getPerfMetricsSummary(24),
    staleTime: 60 * 1000,
    retry: false,
  })
  const models = perfQuery.data?.data?.models ?? []
  const successRate = average(models.map((model) => model.success_rate))
  const stats = [
    {
      label: t('Success rate'),
      value: Number.isFinite(successRate) ? `${successRate.toFixed(2)}%` : '—',
    },
    {
      label: t('Average latency'),
      value: formatLatency(average(models.map((m) => m.avg_latency_ms))),
    },
    {
      label: t('Throughput'),
      value: formatThroughput(average(models.map((m) => m.avg_tps))),
    },
    { label: t('Models monitored'), value: String(models.length) },
  ]

  return (
    <div className='flex flex-col gap-4'>
      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {stats.map((stat) => (
          <div key={stat.label} className={STAT_CARD_CLASS}>
            <span className='text-muted-foreground text-sm'>{stat.label}</span>
            {perfQuery.isLoading ? (
              <Skeleton className='h-7 w-24' />
            ) : (
              <span className='text-2xl font-bold tabular-nums'>
                {stat.value}
              </span>
            )}
          </div>
        ))}
      </div>

      <section className='flex flex-col gap-3'>
        <div className='flex flex-wrap items-baseline justify-between gap-2'>
          <h2 className='text-base font-semibold'>{t('Model performance')}</h2>
          <span className='text-muted-foreground text-xs'>
            {t('Last 24 hours, all traffic on this platform')}
          </span>
        </div>
        <div className='overflow-x-auto rounded-2xl border'>
          <table className='w-full min-w-[42rem] text-sm'>
            <thead>
              <tr className='bg-muted/40 text-muted-foreground text-left text-xs'>
                <th className='px-4 py-3 font-semibold'>{t('Model')}</th>
                <th className='px-4 py-3 text-right font-semibold'>
                  {t('Average latency')}
                </th>
                <th className='px-4 py-3 text-right font-semibold'>
                  {t('Throughput')}
                </th>
                <th className='px-4 py-3 text-right font-semibold'>
                  {t('Success rate')}
                </th>
                <th className='px-4 py-3 font-semibold'>
                  <span className='sr-only'>{t('Recent health')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {perfQuery.isLoading ? (
                <tr>
                  <td colSpan={5} className='px-4 py-3'>
                    <Skeleton className='h-8 w-full' />
                  </td>
                </tr>
              ) : null}
              {!perfQuery.isLoading && models.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className='text-muted-foreground px-4 py-6 text-center text-sm'
                  >
                    {t('No performance data yet.')}
                  </td>
                </tr>
              ) : null}
              {models.map((model) => (
                <tr key={model.model_name} className='border-t'>
                  <td
                    className='max-w-[18rem] px-4 py-3 text-xs'
                    title={model.model_name}
                  >
                    <span className='flex min-w-0 items-center gap-2'>
                      <ModelIcon model={model.model_name} />
                      <span className='truncate'>
                        {getModelDisplayName(model.model_name)}
                      </span>
                    </span>
                  </td>
                  <td className='text-muted-foreground px-4 py-3 text-right tabular-nums'>
                    {formatLatency(model.avg_latency_ms)}
                  </td>
                  <td className='text-muted-foreground px-4 py-3 text-right tabular-nums'>
                    {formatThroughput(model.avg_tps)}
                  </td>
                  <td
                    className={cn(
                      'px-4 py-3 text-right font-medium tabular-nums',
                      getSuccessRateTextClass(model.success_rate)
                    )}
                  >
                    {model.success_rate.toFixed(2)}%
                  </td>
                  <td className='px-4 py-3'>
                    <ModelHealthTrack perf={model} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
