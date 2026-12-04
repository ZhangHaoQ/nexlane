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
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'

import {
  percentChange,
  type DayTotals,
  type RangeSummary,
} from '../../lib/overview-activity'

type Metric = {
  key: string
  label: string
  value: string
  unit?: string
  change: number | null
  series: number[]
}

/** Headline numbers for the selected range, each with its daily trend. */
export function OverviewMetrics(props: {
  range: RangeSummary
  loading: boolean
}) {
  const { t, i18n } = useTranslation()
  const totals = props.range.totals
  const previous = props.range.previous
  const pricePerMillion = (value: { quota: number; tokens: number }) =>
    value.tokens > 0 ? (value.quota / value.tokens) * 1_000_000 : 0
  const seriesOf = (pick: (day: DayTotals) => number) =>
    props.range.daily.map(pick)

  const metrics: Metric[] = [
    {
      key: 'spend',
      label: t('Model spend'),
      value: formatQuota(totals.quota),
      change: percentChange(totals.quota, previous.quota),
      series: seriesOf((day) => day.quota),
    },
    {
      key: 'tokens',
      label: t('Token usage'),
      value: formatCompactNumber(totals.tokens),
      unit: t('tokens'),
      change: percentChange(totals.tokens, previous.tokens),
      series: seriesOf((day) => day.tokens),
    },
    {
      key: 'requests',
      label: t('Requests'),
      value: formatNumber(totals.requests, i18n.language),
      change: percentChange(totals.requests, previous.requests),
      series: seriesOf((day) => day.requests),
    },
    {
      key: 'price',
      label: t('Average price per 1M tokens'),
      value: formatQuota(pricePerMillion(totals)),
      change: percentChange(pricePerMillion(totals), pricePerMillion(previous)),
      series: seriesOf((day) => pricePerMillion(day)),
    },
  ]

  return (
    <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
      {metrics.map((metric) => (
        <article
          key={metric.key}
          className='bg-card flex min-h-32 min-w-0 flex-col justify-between gap-3 rounded-xl border p-5 sm:px-6'
        >
          <span className='text-muted-foreground text-xs'>{metric.label}</span>
          {props.loading ? (
            <Skeleton className='h-12 w-full' />
          ) : (
            <div className='flex items-end justify-between gap-3'>
              <div className='flex min-w-0 flex-col gap-1'>
                <span className='truncate text-xl font-bold tabular-nums'>
                  {metric.value}
                  {metric.unit ? (
                    <span className='text-muted-foreground ml-1 text-xs font-normal'>
                      {metric.unit}
                    </span>
                  ) : null}
                </span>
                <ChangeBadge change={metric.change} />
              </div>
              <Sparkline values={metric.series} />
            </div>
          )}
        </article>
      ))}
    </div>
  )
}

function ChangeBadge(props: { change: number | null }) {
  const { t } = useTranslation()
  if (props.change == null) {
    return (
      <span className='text-muted-foreground text-xs'>
        {t('No previous data')}
      </span>
    )
  }
  const up = props.change >= 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  const magnitude = Math.abs(props.change)
  const label = magnitude >= 999 ? '>999%' : `${magnitude.toFixed(1)}%`
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-xs tabular-nums',
        up ? 'text-success' : 'text-destructive'
      )}
    >
      <Icon aria-hidden='true' className='size-3.5' />
      {up ? '+' : '-'}
      {label}
      <span className='sr-only'>{t('compared with the previous period')}</span>
    </span>
  )
}

/** A small trend line; flat when every value is zero. */
function Sparkline(props: { values: number[] }) {
  const width = 72
  const height = 28
  const max = Math.max(0, ...props.values)
  const count = props.values.length
  if (count < 2) return null
  const points = props.values
    .map((value, index) => {
      const x = (index / (count - 1)) * width
      const y = max > 0 ? height - 2 - (value / max) * (height - 4) : height - 2
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg
      aria-hidden='true'
      viewBox={`0 0 ${width} ${height}`}
      className='text-primary h-7 w-[4.5rem] shrink-0'
    >
      <polyline
        points={points}
        fill='none'
        stroke='currentColor'
        strokeWidth='1.5'
        strokeLinejoin='round'
        strokeLinecap='round'
      />
    </svg>
  )
}
