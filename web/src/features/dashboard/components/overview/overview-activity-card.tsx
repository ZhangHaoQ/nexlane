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
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'

import {
  buildHeatmapWeeks,
  heatLevel,
  type ActivityMetric,
  type DayTotals,
} from '../../lib/overview-activity'
import { SegmentedControl } from './overview-segmented-control'

const HEATMAP_WEEKS = 53
const LEVEL_CLASSES = [
  'bg-muted',
  'bg-primary/25',
  'bg-primary/45',
  'bg-primary/70',
  'bg-primary',
]

type OverviewActivityCardProps = {
  byDay: Map<number, DayTotals>
  today: number
  loading: boolean
}

/** A year of daily activity as a calendar heatmap, next to today's totals. */
export function OverviewActivityCard(props: OverviewActivityCardProps) {
  const { t, i18n } = useTranslation()
  const [metric, setMetric] = useState<ActivityMetric>('quota')
  const weeks = useMemo(
    () => buildHeatmapWeeks(props.byDay, props.today, HEATMAP_WEEKS),
    [props.byDay, props.today]
  )
  const max = useMemo(
    () =>
      Math.max(
        0,
        ...weeks.flatMap((week) => week.map((day) => (day ? day[metric] : 0)))
      ),
    [weeks, metric]
  )
  const todayTotals = props.byDay.get(props.today)
  const monthFormat = new Intl.DateTimeFormat(i18n.language, { month: 'short' })
  const dayFormat = new Intl.DateTimeFormat(i18n.language, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
  const formatMetric = (value: number): string => {
    if (metric === 'quota') return formatQuota(value)
    if (metric === 'tokens') return formatCompactNumber(value)
    return formatNumber(value, i18n.language)
  }

  return (
    <section className='bg-card rounded-2xl border p-5 sm:px-6'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h2 className='text-base font-semibold'>{t('Past year activity')}</h2>
          <p className='text-muted-foreground mt-0.5 text-xs'>
            {t('Your daily usage on Nexlane')}
          </p>
        </div>
        <SegmentedControl
          label={t('Heatmap metric')}
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'quota', label: t('Spend') },
            { value: 'tokens', label: t('Tokens') },
            { value: 'requests', label: t('Requests') },
          ]}
        />
      </div>

      <div className='mt-5 grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-center'>
        <div className='flex flex-col gap-4'>
          <div>
            <p className='text-sm font-semibold'>{t('Today')}</p>
            <p className='text-muted-foreground text-xs'>
              {dayFormat.format(props.today * 1000)}
            </p>
          </div>
          <dl className='grid grid-cols-3 gap-3 lg:grid-cols-1'>
            {[
              {
                key: 'tokens',
                label: t('Tokens'),
                value: formatCompactNumber(todayTotals?.tokens ?? 0),
              },
              {
                key: 'quota',
                label: t('Spend'),
                value: formatQuota(todayTotals?.quota ?? 0),
              },
              {
                key: 'requests',
                label: t('Requests'),
                value: formatNumber(todayTotals?.requests ?? 0, i18n.language),
              },
            ].map((stat) => (
              <div key={stat.key} className='flex flex-col gap-0.5'>
                <dt className='text-muted-foreground text-xs'>{stat.label}</dt>
                <dd className='text-lg font-semibold tabular-nums'>
                  {props.loading ? (
                    <Skeleton className='h-6 w-16' />
                  ) : (
                    stat.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className='min-w-0 overflow-x-auto'>
          <div className='min-w-[40rem]'>
            <div
              aria-hidden='true'
              className='text-muted-foreground ml-9 grid h-4 text-[11px]'
              style={{
                gridTemplateColumns: `repeat(${HEATMAP_WEEKS}, minmax(0, 1fr))`,
              }}
            >
              {weeks.map((week, index) => {
                const first = week.find((day) => day != null)
                const date = first ? new Date(first.dayStart * 1000) : null
                const showMonth =
                  date != null && date.getDate() <= 7 && index > 0
                return (
                  <span
                    key={first?.dayStart ?? index}
                    className='whitespace-nowrap'
                  >
                    {showMonth && date ? monthFormat.format(date) : ''}
                  </span>
                )
              })}
            </div>
            <div className='mt-1.5 flex gap-2'>
              <div
                aria-hidden='true'
                className='text-muted-foreground grid w-7 shrink-0 grid-rows-7 gap-[3px] text-[10px] leading-none'
              >
                {[0, 1, 2, 3, 4, 5, 6].map((weekday) => (
                  <span key={weekday} className='flex items-center'>
                    {weekday % 2 === 0
                      ? new Intl.DateTimeFormat(i18n.language, {
                          weekday: 'short',
                        }).format(new Date(2026, 0, 4 + weekday))
                      : ''}
                  </span>
                ))}
              </div>
              {props.loading ? (
                <Skeleton className='h-[7.5rem] flex-1' />
              ) : (
                <div
                  role='img'
                  aria-label={t('Daily activity for the past year')}
                  className='grid flex-1 grid-flow-col grid-rows-7 gap-[3px]'
                  style={{
                    gridTemplateColumns: `repeat(${HEATMAP_WEEKS}, minmax(0, 1fr))`,
                  }}
                >
                  {weeks.flatMap((week) =>
                    // Only the days after today are empty, at the very end.
                    week.flatMap((day) =>
                      day ? (
                        <span
                          key={day.dayStart}
                          title={`${dayFormat.format(day.dayStart * 1000)} · ${formatMetric(day[metric])}`}
                          className={cn(
                            'aspect-square rounded-[3px]',
                            LEVEL_CLASSES[heatLevel(day[metric], max)]
                          )}
                        />
                      ) : (
                        []
                      )
                    )
                  )}
                </div>
              )}
            </div>
            <div
              aria-hidden='true'
              className='text-muted-foreground mt-3 flex items-center justify-end gap-1 text-[11px]'
            >
              <span className='mr-1'>{t('Less')}</span>
              {LEVEL_CLASSES.map((levelClass) => (
                <span
                  key={levelClass}
                  className={cn('size-2.5 rounded-[3px]', levelClass)}
                />
              ))}
              <span className='ml-1'>{t('More')}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
