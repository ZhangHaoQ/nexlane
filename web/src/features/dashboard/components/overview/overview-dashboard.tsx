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
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { getApiKeys } from '@/features/keys/api'
import { useAuthStore } from '@/stores/auth-store'

import { useOverviewActivity } from '../../hooks/use-overview-activity'
import {
  useAnnouncements,
  useApiInfo,
  useDashboardContentVisibility,
  useFAQ,
} from '../../hooks/use-status-data'
import {
  addLocalDays,
  foldDailyTotals,
  summarizeRange,
} from '../../lib/overview-activity'
import { FAQPanel } from './faq-panel'
import { OverviewActivityCard } from './overview-activity-card'
import { OverviewAnnouncementBar } from './overview-announcement-bar'
import { OverviewFunds } from './overview-funds'
import { OverviewMetrics } from './overview-metrics'
import { OverviewModelUsage } from './overview-model-usage'
import { OverviewOnboardingChecklist } from './overview-onboarding-checklist'
import { OverviewQuickStart } from './overview-quick-start'
import { OverviewResources } from './overview-resources'
import { SegmentedControl } from './overview-segmented-control'
import { RecentRequestsPanel } from './recent-requests-panel'
import { UptimePanel } from './uptime-panel'

type RangeId = 'yesterday' | '7d' | '30d'

/**
 * Console home, top to bottom: a year of activity, balance and plan, the
 * selected period's numbers and model split, then the way in for new calls
 * and the latest requests.
 */
export function OverviewDashboard() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.auth.user)
  const { items: apiInfoItems } = useApiInfo()
  const { items: announcements } = useAnnouncements()
  const { items: faqItems } = useFAQ()
  const visibility = useDashboardContentVisibility()
  const activity = useOverviewActivity()
  const [rangeId, setRangeId] = useState<RangeId>('7d')

  const byDay = useMemo(() => foldDailyTotals(activity.rows), [activity.rows])
  const month = useMemo(
    () => summarizeRange(activity.rows, activity.today, 30),
    [activity.rows, activity.today]
  )
  const range = useMemo(() => {
    if (rangeId === 'yesterday') {
      return summarizeRange(activity.rows, addLocalDays(activity.today, -1), 1)
    }
    return summarizeRange(
      activity.rows,
      activity.today,
      rangeId === '7d' ? 7 : 30
    )
  }, [activity.rows, activity.today, rangeId])

  const apiKeysQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'api-keys'],
    queryFn: async () => {
      const result = await getApiKeys({ p: 1, size: 10 })
      return result.success ? (result.data?.items ?? []) : []
    },
    staleTime: 60 * 1000,
  })
  const defaultKey =
    apiKeysQuery.data?.find((key) => key.status === 1) ??
    apiKeysQuery.data?.[0] ??
    null

  return (
    <div className='flex flex-col gap-8'>
      {visibility.announcements ? (
        <OverviewAnnouncementBar items={announcements} />
      ) : null}

      {apiKeysQuery.isSuccess ? (
        <OverviewOnboardingChecklist
          hasApiKey={(apiKeysQuery.data?.length ?? 0) > 0}
          hasCredit={
            Number(user?.quota ?? 0) > 0 || Number(user?.used_quota ?? 0) > 0
          }
          hasRequest={Number(user?.request_count ?? 0) > 0}
        />
      ) : null}

      <OverviewActivityCard
        byDay={byDay}
        today={activity.today}
        loading={activity.loading}
      />

      <OverviewFunds
        balance={Number(user?.quota ?? 0)}
        month={month}
        loading={activity.recentLoading}
      />

      <section className='flex flex-col gap-3'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h2 className='text-base font-semibold'>{t('Activity and data')}</h2>
          <SegmentedControl
            label={t('Time range')}
            value={rangeId}
            onChange={setRangeId}
            options={[
              { value: 'yesterday', label: t('Yesterday') },
              { value: '7d', label: t('7 days') },
              { value: '30d', label: t('30 days') },
            ]}
          />
        </div>
        <OverviewMetrics range={range} loading={activity.recentLoading} />
        <OverviewModelUsage range={range} loading={activity.recentLoading} />
      </section>

      <section className='flex flex-col gap-3'>
        <h2 className='text-base font-semibold'>{t('Quick start')}</h2>
        <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
          <OverviewQuickStart
            routes={visibility.apiInfo ? apiInfoItems : []}
            apiKey={defaultKey}
          />
          <OverviewResources />
        </div>
      </section>

      <RecentRequestsPanel />

      {visibility.uptimeKuma ? <UptimePanel /> : null}

      {visibility.faq && faqItems.length > 0 ? (
        <FAQPanel items={faqItems} />
      ) : null}
    </div>
  )
}
