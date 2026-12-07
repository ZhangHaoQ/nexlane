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
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { formatCompactNumber, formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ModelIcon } from '@/components/model-icon'
import { getModelDisplayName } from '@/lib/model-display-name'

import { OTHER_MODELS, type RangeSummary } from '../../lib/overview-activity'
import { MODEL_COLOR_CLASSES, OTHER_MODEL_COLOR_CLASS } from './model-colors'
import { SegmentedControl } from './overview-segmented-control'

const RANKING_LIMIT = 5

type RankingMetric = 'quota' | 'tokens'

/** Daily spend stacked by model, beside the most used models. */
export function OverviewModelUsage(props: {
  range: RangeSummary
  loading: boolean
}) {
  return (
    <div className='grid gap-4 xl:grid-cols-2'>
      <ModelSpendChart range={props.range} loading={props.loading} />
      <ModelRanking range={props.range} loading={props.loading} />
    </div>
  )
}

function colorFor(range: RangeSummary, model: string): string {
  const index = range.chartModels.indexOf(model)
  return index >= 0 ? MODEL_COLOR_CLASSES[index] : OTHER_MODEL_COLOR_CLASS
}

function ModelSpendChart(props: { range: RangeSummary; loading: boolean }) {
  const { t, i18n } = useTranslation()
  const days = props.range.modelDaily
  const totals = days.map((day) =>
    Object.values(day.byModel).reduce((sum, value) => sum + value, 0)
  )
  const max = Math.max(0, ...totals)
  const dateFormat = new Intl.DateTimeFormat(i18n.language, {
    month: 'numeric',
    day: 'numeric',
  })
  const keys = [...props.range.chartModels, OTHER_MODELS]
  const labelEvery = Math.max(1, Math.ceil(days.length / 6))

  return (
    <section className='bg-card flex min-w-0 flex-col gap-4 rounded-2xl border p-5 sm:px-6'>
      <div>
        <h3 className='text-sm font-semibold'>{t('Model spend')}</h3>
        <p className='text-muted-foreground mt-0.5 text-xs'>
          {t('Daily spend, stacked by model')}
        </p>
      </div>
      {props.loading ? (
        <Skeleton className='h-56 w-full' />
      ) : (
        <>
          <div className='flex gap-2'>
            <div className='text-muted-foreground flex h-52 w-12 shrink-0 flex-col justify-between text-right text-[11px] tabular-nums'>
              <span>{formatQuota(max)}</span>
              <span>{formatQuota(max / 2)}</span>
              <span>0</span>
            </div>
            <div
              role='img'
              aria-label={t('Daily spend by model')}
              className='flex h-52 flex-1 items-end gap-[3px] border-b'
            >
              {days.map((day, index) => (
                <div
                  key={day.dayStart}
                  title={`${dateFormat.format(day.dayStart * 1000)} · ${formatQuota(totals[index])}`}
                  className='flex min-w-0 flex-1 flex-col-reverse overflow-hidden rounded-t-[3px]'
                  style={{
                    height:
                      max > 0 && totals[index] > 0
                        ? `${Math.max((totals[index] / max) * 100, 1)}%`
                        : '2px',
                  }}
                >
                  {totals[index] > 0 ? (
                    keys.map((key) =>
                      day.byModel[key] ? (
                        <span
                          key={key}
                          className={colorFor(props.range, key)}
                          style={{
                            height: `${(day.byModel[key] / totals[index]) * 100}%`,
                          }}
                        />
                      ) : null
                    )
                  ) : (
                    <span className='bg-muted h-full' />
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className='text-muted-foreground ml-14 flex gap-[3px] text-[11px]'>
            {days.map((day, index) => (
              <span
                key={day.dayStart}
                className='min-w-0 flex-1 overflow-visible whitespace-nowrap'
              >
                {index % labelEvery === 0
                  ? dateFormat.format(day.dayStart * 1000)
                  : ''}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function ModelRanking(props: { range: RangeSummary; loading: boolean }) {
  const { t } = useTranslation()
  const [metric, setMetric] = useState<RankingMetric>('quota')
  const ranked = [...props.range.models]
    .sort((a, b) => b[metric] - a[metric])
    .slice(0, RANKING_LIMIT)
  const total = props.range.totals[metric]
  const top = ranked[0]?.[metric] ?? 0

  return (
    <section className='bg-card flex min-w-0 flex-col gap-4 rounded-2xl border p-5 sm:px-6'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h3 className='text-sm font-semibold'>{t('Model ranking')}</h3>
          <p className='text-muted-foreground mt-0.5 text-xs'>
            {t('Your most used models in this period')}
          </p>
        </div>
        <SegmentedControl
          label={t('Ranking metric')}
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'quota', label: t('Spend') },
            { value: 'tokens', label: t('Tokens') },
          ]}
        />
      </div>
      {props.loading ? (
        <Skeleton className='h-56 w-full' />
      ) : (
        <ol className='flex flex-1 flex-col gap-4'>
          {ranked.length === 0 ? (
            <li className='text-muted-foreground flex flex-1 items-center justify-center py-10 text-sm'>
              {t('No model usage in this period')}
            </li>
          ) : null}
          {ranked.map((item, index) => (
            <li
              key={item.model}
              className='grid grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,1fr)_4.5rem] items-center gap-3'
            >
              <span className='text-muted-foreground text-sm tabular-nums'>
                {index + 1}
              </span>
              <span className='flex min-w-0 items-center gap-2'>
                <span
                  className={cn(
                    'size-2 shrink-0 rounded-[2px]',
                    colorFor(props.range, item.model)
                  )}
                />
                <ModelIcon model={item.model} />
                <span className='truncate text-xs' title={item.model}>
                  {getModelDisplayName(item.model)}
                </span>
              </span>
              <span className='bg-muted h-2 overflow-hidden rounded-full'>
                <span
                  className={cn(
                    'block h-full rounded-full',
                    colorFor(props.range, item.model)
                  )}
                  style={{
                    width: top > 0 ? `${(item[metric] / top) * 100}%` : '0%',
                  }}
                />
              </span>
              <span className='flex flex-col items-end'>
                <span className='text-sm font-semibold tabular-nums'>
                  {metric === 'quota'
                    ? formatQuota(item.quota)
                    : formatCompactNumber(item.tokens)}
                </span>
                <span className='text-muted-foreground text-[11px] tabular-nums'>
                  {total > 0
                    ? `${((item[metric] / total) * 100).toFixed(1)}%`
                    : '0%'}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <Link
        to='/dashboard/$section'
        params={{ section: 'models' }}
        className='text-muted-foreground hover:text-foreground mx-auto inline-flex min-h-8 items-center gap-1 text-xs'
      >
        {t('View full analytics')}
        <ChevronRight aria-hidden='true' className='size-3.5' />
      </Link>
    </section>
  )
}
