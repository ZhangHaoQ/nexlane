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

import { ModelIcon } from '@/components/model-icon'
import { Skeleton } from '@/components/ui/skeleton'
import type { ModelAnalyticsData } from '@/features/dashboard/hooks/use-model-analytics'
import {
  OTHER_SERIES_COLOR,
  buildModelRanking,
  type AnalyticsMetric,
} from '@/features/dashboard/lib/model-analytics'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { getModelDisplayName } from '@/lib/model-display-name'

import { ChangeLabel } from './analytics-kpi-grid'
import { AnalyticsMetricSelect } from './analytics-metric-select'

const METRIC_OPTIONS: { value: AnalyticsMetric; labelKey: string }[] = [
  { value: 'quota', labelKey: 'Cost Ranking' },
  { value: 'tokens', labelKey: 'Token Ranking' },
  { value: 'requests', labelKey: 'Request Ranking' },
]

const RANK_LIMIT = 8

/** Top models by the chosen metric, with share, relative bar and change. */
export function ModelRanking(props: {
  data?: ModelAnalyticsData
  loading: boolean
  colors: Map<string, string>
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const [metric, setMetric] = useState<AnalyticsMetric>('tokens')

  const rows = useMemo(
    () =>
      props.data
        ? buildModelRanking(
            props.data.current,
            props.data.previous,
            metric
          ).slice(0, RANK_LIMIT)
        : null,
    [props.data, metric]
  )
  const top = rows?.[0]?.value ?? 0

  const formatValue = (value: number) => {
    if (metric === 'quota') return formatQuota(value)
    if (metric === 'tokens') return formatCompactNumber(value, locale)
    return formatNumber(value, locale)
  }

  let content
  if (!rows) {
    content = (
      <div className='mt-4 space-y-3'>
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className='h-12 w-full' />
        ))}
      </div>
    )
  } else if (rows.length === 0) {
    content = (
      <div className='text-muted-foreground flex flex-1 items-center justify-center py-16 text-sm'>
        {t('No usage in this period')}
      </div>
    )
  } else {
    content = (
      <ol className='mt-2 flex list-none flex-col p-0'>
        {rows.map((row, index) => (
          <li
            key={row.model}
            className='border-border/60 flex items-center gap-3 border-b py-3 last:border-b-0 sm:gap-4'
          >
            <span className='text-muted-foreground w-5 shrink-0 text-center text-sm font-semibold tabular-nums'>
              {index + 1}
            </span>
            <span className='bg-muted flex size-9 shrink-0 items-center justify-center rounded-full'>
              <ModelIcon model={row.model} size={20} />
            </span>
            <span
              className='w-28 min-w-0 shrink-0 truncate text-sm font-medium sm:w-36'
              title={row.model}
            >
              {getModelDisplayName(row.model)}
            </span>
            <span className='text-muted-foreground hidden w-14 shrink-0 text-right text-xs tabular-nums sm:block'>
              {row.share.toFixed(2)}%
            </span>
            <span className='bg-muted h-2.5 min-w-10 flex-1 overflow-hidden rounded-full'>
              <span
                className='block h-full rounded-full'
                style={{
                  width: `${top > 0 ? Math.max(2, (row.value / top) * 100) : 0}%`,
                  backgroundColor:
                    props.colors.get(row.model) ?? OTHER_SERIES_COLOR,
                }}
              />
            </span>
            <span className='flex w-24 shrink-0 flex-col items-end gap-0.5'>
              <span className='text-sm font-semibold tabular-nums'>
                {formatValue(row.value)}
              </span>
              <ChangeLabel value={row.change} className='text-[11px]' />
            </span>
          </li>
        ))}
      </ol>
    )
  }

  return (
    <section className='bg-card flex min-w-0 flex-col rounded-2xl border p-5'>
      <header className='flex items-center justify-between gap-3'>
        <h2 className='text-base font-semibold'>{t('Model Ranking')}</h2>
        <AnalyticsMetricSelect
          value={metric}
          onChange={setMetric}
          options={METRIC_OPTIONS}
        />
      </header>

      {content}
    </section>
  )
}
