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
import { useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import type { ModelAnalyticsData } from '@/features/dashboard/hooks/use-model-analytics'
import {
  buildBuckets,
  bucketSecondsFor,
  changePercent,
  summarizeRows,
  type AnalyticsTotals,
} from '@/features/dashboard/lib/model-analytics'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'

type Kpi = {
  key: string
  labelKey: string
  unitKey?: string
  /** Value of the figure for a span of the given length in minutes. */
  compute: (totals: AnalyticsTotals, minutes: number) => number
  format: 'quota' | 'compact' | 'number'
}

const ratio = (a: number, b: number) => (b > 0 ? a / b : 0)

const KPIS: Kpi[] = [
  {
    key: 'quota',
    labelKey: 'Total Cost',
    compute: (t) => t.quota,
    format: 'quota',
  },
  {
    key: 'tokens',
    labelKey: 'Token Usage',
    unitKey: 'tokens',
    compute: (t) => t.tokens,
    format: 'compact',
  },
  {
    key: 'requests',
    labelKey: 'Requests',
    compute: (t) => t.requests,
    format: 'number',
  },
  {
    key: 'unit-price',
    labelKey: 'Blended Unit Price',
    unitKey: '/ 1M tokens',
    compute: (t) => ratio(t.quota, t.tokens) * 1e6,
    format: 'quota',
  },
  {
    key: 'cost-per-request',
    labelKey: 'Cost per Request',
    compute: (t) => ratio(t.quota, t.requests),
    format: 'quota',
  },
  {
    key: 'tokens-per-request',
    labelKey: 'Tokens per Request',
    unitKey: 'tokens',
    compute: (t) => ratio(t.tokens, t.requests),
    format: 'compact',
  },
  {
    key: 'models',
    labelKey: 'Models Used',
    compute: (t) => t.models,
    format: 'number',
  },
  {
    key: 'rpm',
    labelKey: 'Average RPM',
    compute: (t, minutes) => ratio(t.requests, minutes),
    format: 'number',
  },
]

/**
 * Headline figures for the range, each with its change against the previous
 * range and a sparkline of how it moved across the range.
 */
export function AnalyticsKpiGrid(props: {
  data?: ModelAnalyticsData
  loading: boolean
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)

  const cards = useMemo(() => {
    if (!props.data) return null
    const { range, current, previous } = props.data
    const minutes = (range.end - range.start) / 60
    const bucketMinutes = bucketSecondsFor(range.end - range.start) / 60
    const now = summarizeRows(current)
    const before = summarizeRows(previous)
    const buckets = buildBuckets(current, range)
    return KPIS.map((kpi) => {
      const value = kpi.compute(now, minutes)
      return {
        kpi,
        value,
        change: changePercent(value, kpi.compute(before, minutes)),
        series: buckets.map((bucket) =>
          kpi.compute({ ...bucket, models: bucket.byModel.size }, bucketMinutes)
        ),
      }
    })
  }, [props.data])

  const format = (value: number, kind: Kpi['format']) => {
    if (kind === 'quota') return formatQuota(value)
    if (kind === 'compact') return formatCompactNumber(value, locale)
    return formatNumber(value, locale)
  }

  return (
    <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
      {KPIS.map((kpi, index) => {
        const card = cards?.[index]
        return (
          <div
            key={kpi.key}
            className='bg-card flex min-h-[7.5rem] min-w-0 items-end justify-between gap-3 rounded-2xl border p-5'
          >
            <div className='flex min-w-0 flex-col gap-2.5'>
              <div className='text-muted-foreground truncate text-[13px]'>
                {t(kpi.labelKey)}
              </div>
              {props.loading && !card ? (
                <>
                  <Skeleton className='h-7 w-28' />
                  <Skeleton className='h-3.5 w-14' />
                </>
              ) : (
                <>
                  <div className='flex min-w-0 flex-wrap items-baseline gap-x-1.5'>
                    <span className='text-foreground text-[26px] leading-8 font-semibold tracking-[-0.02em] tabular-nums'>
                      {card ? format(card.value, kpi.format) : '--'}
                    </span>
                    {kpi.unitKey ? (
                      <span className='text-muted-foreground shrink-0 text-xs'>
                        {t(kpi.unitKey)}
                      </span>
                    ) : null}
                  </div>
                  <ChangeLabel value={card?.change ?? null} />
                </>
              )}
            </div>
            {card ? <Sparkline values={card.series} /> : null}
          </div>
        )
      })}
    </div>
  )
}

/** Signed change against the previous range; "—" when there is none. */
export function ChangeLabel(props: {
  value: number | null
  className?: string
}) {
  const { t } = useTranslation()
  if (props.value == null || !Number.isFinite(props.value)) {
    return (
      <span
        className={cn('text-muted-foreground text-xs', props.className)}
        title={t('No data for the previous period')}
      >
        —
      </span>
    )
  }
  const up = props.value >= 0
  const magnitude = Math.abs(props.value)
  const text = magnitude >= 1000 ? '>999%' : `${magnitude.toFixed(2)}%`
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium tabular-nums',
        up
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-red-600 dark:text-red-400',
        props.className
      )}
      title={t('Compared with the previous period')}
    >
      <span aria-hidden='true' className='text-[9px]'>
        {up ? '▲' : '▼'}
      </span>
      {up ? '+' : '-'}
      {text}
    </span>
  )
}

const SPARK_W = 112
const SPARK_H = 40

function Sparkline(props: { values: number[] }) {
  const gradientId = useId()
  if (props.values.length < 2) return null
  const max = Math.max(...props.values)
  const min = Math.min(...props.values)
  const span = max - min || 1
  const step = SPARK_W / (props.values.length - 1)
  const points = props.values.map((value, i) => [
    i * step,
    SPARK_H - 3 - ((value - min) / span) * (SPARK_H - 6),
  ])
  const line = points
    .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ')
  return (
    <svg
      aria-hidden='true'
      viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
      className='h-10 w-28 shrink-0 overflow-visible text-[#4f7cff]'
    >
      <defs>
        <linearGradient id={gradientId} x1='0' x2='0' y1='0' y2='1'>
          <stop offset='0%' stopColor='currentColor' stopOpacity='0.28' />
          <stop offset='100%' stopColor='currentColor' stopOpacity='0' />
        </linearGradient>
      </defs>
      <path
        d={`${line} L${SPARK_W} ${SPARK_H} L0 ${SPARK_H} Z`}
        fill={`url(#${gradientId})`}
      />
      <path
        d={line}
        fill='none'
        stroke='currentColor'
        strokeWidth='1.6'
        strokeLinejoin='round'
        strokeLinecap='round'
      />
    </svg>
  )
}
