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
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import type { ModelAnalyticsData } from '@/features/dashboard/hooks/use-model-analytics'
import {
  OTHER_SERIES_COLOR,
  bucketSecondsFor,
  buildBuckets,
  type AnalyticsMetric,
} from '@/features/dashboard/lib/model-analytics'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { getModelDisplayName } from '@/lib/model-display-name'
import { cn } from '@/lib/utils'

import { AnalyticsMetricSelect } from './analytics-metric-select'

const METRIC_OPTIONS: { value: AnalyticsMetric; labelKey: string }[] = [
  { value: 'quota', labelKey: 'Cost' },
  { value: 'tokens', labelKey: 'Token Usage' },
  { value: 'requests', labelKey: 'Requests' },
]

const OTHER_KEY = '__other__'
const MAX_X_LABELS = 8
const GRID_LINES = 4

/** Rounds a chart maximum up to 1, 2, 2.5 or 5 times a power of ten. */
function niceCeil(value: number): number {
  if (value <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= value) ?? 10
  return step * power
}

/** Stacked per-model bars over the range, one bar per hour or day. */
export function ModelUsageChart(props: {
  data?: ModelAnalyticsData
  loading: boolean
  colors: Map<string, string>
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const [metric, setMetric] = useState<AnalyticsMetric>('quota')
  const [hovered, setHovered] = useState<number | null>(null)

  const formatValue = (value: number, compact = false) => {
    if (metric === 'quota') return formatQuota(value)
    return compact
      ? formatCompactNumber(value, locale)
      : formatNumber(value, locale)
  }

  const chart = useMemo(() => {
    if (!props.data) return null
    const { range, current } = props.data
    const hourly = bucketSecondsFor(range.end - range.start) === 3600
    const dateFormat = new Intl.DateTimeFormat(
      locale,
      hourly
        ? { hour: '2-digit', minute: '2-digit' }
        : { month: 'short', day: 'numeric' }
    )
    const bars = buildBuckets(current, range).map((bucket) => {
      const segments = new Map<string, number>()
      for (const [model, totals] of bucket.byModel) {
        const key = props.colors.has(model) ? model : OTHER_KEY
        segments.set(key, (segments.get(key) ?? 0) + totals[metric])
      }
      return {
        start: bucket.start,
        label: dateFormat.format(new Date(bucket.start * 1000)),
        total: bucket[metric],
        segments,
      }
    })
    const max = niceCeil(Math.max(0, ...bars.map((bar) => bar.total)))
    const order = [...props.colors.keys(), OTHER_KEY]
    const hasOther = bars.some((bar) => (bar.segments.get(OTHER_KEY) ?? 0) > 0)
    return { bars, max, order, hasOther }
  }, [props.data, props.colors, metric, locale])

  const colorOf = (key: string) => props.colors.get(key) ?? OTHER_SERIES_COLOR
  const nameOf = (key: string) =>
    key === OTHER_KEY ? t('Other') : getModelDisplayName(key)
  const labelEvery = chart
    ? Math.max(1, Math.ceil(chart.bars.length / MAX_X_LABELS))
    : 1
  const hoveredBar = chart && hovered != null ? chart.bars[hovered] : null
  const hoveredRatio =
    chart && hovered != null ? hovered / chart.bars.length : 0
  const barWidthRatio = chart ? 1 / chart.bars.length : 0

  return (
    <section className='bg-card flex min-w-0 flex-col rounded-2xl border p-5'>
      <header className='flex items-center justify-between gap-3'>
        <h2 className='text-base font-semibold'>{t('Model Usage & Cost')}</h2>
        <AnalyticsMetricSelect
          value={metric}
          onChange={setMetric}
          options={METRIC_OPTIONS}
        />
      </header>

      {!chart ? (
        <Skeleton className='mt-6 h-72 w-full' />
      ) : (
        <>
          <div className='relative mt-6 flex h-72 gap-3'>
            <div className='text-muted-foreground flex w-14 shrink-0 flex-col justify-between pb-6 text-right text-[11px] tabular-nums'>
              {Array.from({ length: GRID_LINES + 1 }, (_, i) => (
                <span
                  key={i}
                  className='-translate-y-1/2 first:translate-y-0 last:translate-y-1/2'
                >
                  {formatValue(
                    (chart.max * (GRID_LINES - i)) / GRID_LINES,
                    true
                  )}
                </span>
              ))}
            </div>
            <div className='relative flex min-w-0 flex-1 flex-col'>
              <div className='relative flex-1'>
                {Array.from({ length: GRID_LINES + 1 }, (_, i) => (
                  <div
                    key={i}
                    aria-hidden='true'
                    className={cn(
                      'absolute inset-x-0 border-t',
                      i === GRID_LINES
                        ? 'border-border'
                        : 'border-border/60 border-dashed'
                    )}
                    style={{ top: `${(i / GRID_LINES) * 100}%` }}
                  />
                ))}
                <div
                  className={cn(
                    'absolute inset-0 flex items-end',
                    chart.bars.length > 40 ? 'gap-px' : 'gap-[3px] sm:gap-1.5'
                  )}
                  onMouseLeave={() => setHovered(null)}
                >
                  {chart.bars.map((bar, index) => (
                    <div
                      key={bar.start}
                      className='flex h-full min-w-0 flex-1 flex-col justify-end'
                      onMouseEnter={() => setHovered(index)}
                    >
                      <div
                        className={cn(
                          'flex w-full flex-col-reverse overflow-hidden rounded-t-[3px] transition-opacity',
                          hovered != null && hovered !== index && 'opacity-50'
                        )}
                        style={{ height: `${(bar.total / chart.max) * 100}%` }}
                      >
                        {chart.order.map((key) => {
                          const value = bar.segments.get(key) ?? 0
                          if (value <= 0 || bar.total <= 0) return null
                          return (
                            <div
                              key={key}
                              className='w-full shrink-0'
                              style={{
                                height: `${(value / bar.total) * 100}%`,
                                backgroundColor: colorOf(key),
                              }}
                            />
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {hoveredBar ? (
                  <div
                    role='tooltip'
                    className='bg-popover text-popover-foreground pointer-events-none absolute top-2 z-10 w-56 rounded-xl border p-3 text-xs shadow-lg'
                    style={
                      hoveredRatio > 0.5
                        ? {
                            right: `${(1 - hoveredRatio) * 100}%`,
                          }
                        : {
                            left: `${(hoveredRatio + barWidthRatio) * 100}%`,
                          }
                    }
                  >
                    <div className='mb-2 flex justify-between font-medium'>
                      <span>{hoveredBar.label}</span>
                      <span className='tabular-nums'>
                        {formatValue(hoveredBar.total)}
                      </span>
                    </div>
                    <ul className='space-y-1'>
                      {chart.order
                        .filter(
                          (key) => (hoveredBar.segments.get(key) ?? 0) > 0
                        )
                        .map((key) => (
                          <li key={key} className='flex items-center gap-2'>
                            <span
                              className='size-2 shrink-0 rounded-full'
                              style={{ backgroundColor: colorOf(key) }}
                            />
                            <span className='text-muted-foreground min-w-0 flex-1 truncate'>
                              {nameOf(key)}
                            </span>
                            <span className='tabular-nums'>
                              {formatValue(hoveredBar.segments.get(key) ?? 0)}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                ) : null}
              </div>
              <div className='text-muted-foreground flex h-6 items-end text-[11px] tabular-nums'>
                {chart.bars.map((bar, index) => (
                  <span
                    key={bar.start}
                    className='min-w-0 flex-1 overflow-visible text-center whitespace-nowrap'
                  >
                    {index % labelEvery === 0 ? bar.label : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <ul className='mt-4 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0 text-xs'>
            {chart.order
              .filter((key) => key !== OTHER_KEY || chart.hasOther)
              .map((key) => (
                <li
                  key={key}
                  className='text-muted-foreground flex items-center gap-1.5'
                >
                  <span
                    className='size-2 rounded-full'
                    style={{ backgroundColor: colorOf(key) }}
                  />
                  {nameOf(key)}
                </li>
              ))}
          </ul>
        </>
      )}
    </section>
  )
}
