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
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getPublicPlans,
  getSelfSubscriptionFull,
} from '@/features/subscriptions/api'
import { formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'
import { getModelDisplayName } from '@/lib/model-display-name'

import { OTHER_MODELS, type RangeSummary } from '../../lib/overview-activity'
import { MODEL_COLOR_CLASSES, OTHER_MODEL_COLOR_CLASS } from './model-colors'

const CARD_CLASS =
  'bg-card flex min-h-44 min-w-0 flex-col justify-between gap-5 rounded-2xl border p-5 sm:px-6'

type OverviewFundsProps = {
  balance: number
  /** Last 30 days, used for the spend split and the runway estimate. */
  month: RangeSummary
  loading: boolean
}

/** Balance, the active plan and how the last 30 days of spend split. */
export function OverviewFunds(props: OverviewFundsProps) {
  const { t } = useTranslation()
  const plansQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'plans'],
    queryFn: async () => {
      const [plans, self] = await Promise.all([
        getPublicPlans(),
        getSelfSubscriptionFull(),
      ])
      return {
        plans: plans.success ? (plans.data ?? []) : [],
        active: self.success ? (self.data?.subscriptions ?? []) : [],
      }
    },
    staleTime: 60 * 1000,
  })
  const plans = plansQuery.data?.plans ?? []
  const active = plansQuery.data?.active[0]?.subscription
  const showPlanCard = plans.length > 0 || active != null

  const dailyAverage = props.month.totals.quota / 30
  let runway = t('No usage in the last 30 days')
  if (props.balance <= 0) runway = t('Balance depleted')
  else if (dailyAverage > 0) {
    const days = Math.floor(props.balance / dailyAverage)
    runway =
      days > 999
        ? t('Lasts 999+ days at your current usage')
        : t('Lasts about {{count}} days at your current usage', { count: days })
  }

  return (
    <section className='flex flex-col gap-3'>
      <h2 className='text-base font-semibold'>{t('Balance and spend')}</h2>
      <div className='grid gap-4 md:grid-cols-2'>
        <article className={CARD_CLASS}>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <h3 className='text-sm font-semibold'>{t('Balance')}</h3>
              <p className='text-muted-foreground mt-0.5 text-xs'>
                {t('Pay-as-you-go credit for every API call')}
              </p>
            </div>
            <Button
              size='sm'
              variant='secondary'
              render={<Link to='/wallet' />}
            >
              {t('Top up')}
            </Button>
          </div>
          <div className='flex flex-col gap-1'>
            <span className='text-3xl font-bold tracking-tight tabular-nums'>
              {formatQuota(props.balance)}
            </span>
            <span className='text-muted-foreground text-xs'>{runway}</span>
          </div>
        </article>

        {showPlanCard ? (
          <article className={CARD_CLASS}>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <h3 className='text-sm font-semibold'>
                  {active
                    ? (plans.find((record) => record.plan.id === active.plan_id)
                        ?.plan.title ?? t('Subscription'))
                    : t('No active plan')}
                </h3>
                <p className='text-muted-foreground mt-0.5 text-xs'>
                  {active
                    ? t('Plan credit is used before your balance')
                    : t('Plans bundle monthly credit at a better rate')}
                </p>
              </div>
              <Button
                size='sm'
                variant='secondary'
                render={<Link to='/wallet' />}
              >
                {active ? t('Manage') : t('View plans')}
              </Button>
            </div>
            {active ? (
              <PlanUsage
                used={active.amount_used}
                total={active.amount_total}
                endTime={active.end_time}
              />
            ) : (
              <p className='text-muted-foreground text-xs'>
                {t('{{count}} plans available', { count: plans.length })}
              </p>
            )}
          </article>
        ) : null}

        <article className={CARD_CLASS}>
          <div>
            <h3 className='text-sm font-semibold'>{t('Spend')}</h3>
            <p className='text-muted-foreground mt-0.5 text-xs'>
              {t('Last 30 days, split by model')}
            </p>
          </div>
          {props.loading ? (
            <Skeleton className='h-16 w-full' />
          ) : (
            <SpendSplit month={props.month} />
          )}
        </article>
      </div>
    </section>
  )
}

function PlanUsage(props: { used: number; total: number; endTime: number }) {
  const { t, i18n } = useTranslation()
  const percent =
    props.total > 0 ? Math.min(100, (props.used / props.total) * 100) : 0
  const endDate = new Intl.DateTimeFormat(i18n.language, {
    month: 'short',
    day: 'numeric',
  }).format(props.endTime * 1000)
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-baseline justify-between gap-2 text-xs'>
        <span className='text-muted-foreground'>
          {formatQuota(props.used)} / {formatQuota(props.total)}
        </span>
        <span className='text-muted-foreground'>
          {t('Ends {{date}}', { date: endDate })}
        </span>
      </div>
      <div
        role='progressbar'
        aria-label={t('Plan credit used')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className='bg-muted h-2 overflow-hidden rounded-full'
      >
        <div
          className='bg-primary h-full rounded-full'
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

function SpendSplit(props: { month: RangeSummary }) {
  const { t } = useTranslation()
  const total = props.month.totals.quota
  const charted = new Set(props.month.chartModels)
  const otherQuota = props.month.models
    .filter((item) => !charted.has(item.model))
    .reduce((sum, item) => sum + item.quota, 0)
  const segments = [
    ...props.month.chartModels.map((model, index) => ({
      key: model,
      label: getModelDisplayName(model),
      quota:
        props.month.models.find((item) => item.model === model)?.quota ?? 0,
      colorClass: MODEL_COLOR_CLASSES[index],
    })),
    ...(otherQuota > 0
      ? [
          {
            key: OTHER_MODELS,
            label: t('Other models'),
            quota: otherQuota,
            colorClass: OTHER_MODEL_COLOR_CLASS,
          },
        ]
      : []),
  ]

  return (
    <div className='flex flex-col gap-3'>
      <span className='text-3xl font-bold tracking-tight tabular-nums'>
        {formatQuota(total)}
      </span>
      <div className='bg-muted flex h-2 overflow-hidden rounded-full'>
        {total > 0
          ? segments.map((segment) => (
              <span
                key={segment.key}
                className={segment.colorClass}
                style={{ width: `${(segment.quota / total) * 100}%` }}
              />
            ))
          : null}
      </div>
      {segments.length > 0 ? (
        <ul className='text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs'>
          {segments.map((segment) => (
            <li key={segment.key} className='flex min-w-0 items-center gap-1.5'>
              <span
                className={cn(
                  'size-2 shrink-0 rounded-[2px]',
                  segment.colorClass
                )}
              />
              <span className='max-w-40 truncate'>{segment.label}</span>
            </li>
          ))}
        </ul>
      ) : (
        <span className='text-muted-foreground text-xs'>
          {t('No spend yet')}
        </span>
      )}
    </div>
  )
}
