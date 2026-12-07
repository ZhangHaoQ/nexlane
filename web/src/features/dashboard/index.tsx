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
import { getRouteApi, Link } from '@tanstack/react-router'
import { Eye, EyeOff, Plus } from 'lucide-react'
import { useState, useCallback, lazy, Suspense, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'
import { FadeIn } from '@/components/page-transition'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ROLE } from '@/lib/roles'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import { ModelPerformanceTable } from './components/models/model-performance-table'
import { ModelsFilter } from './components/models/models-filter-dialog'
import { OverviewDashboard } from './components/overview/overview-dashboard'
import { OverviewGreeting } from './components/overview/overview-greeting'
import {
  buildDefaultDashboardFilters,
  getDefaultDays,
  getSavedChartPreferences,
  getSavedGranularity,
} from './lib'
import {
  type DashboardSectionId,
  DASHBOARD_DEFAULT_SECTION,
} from './section-registry'
import type { DashboardFilters, UserChartsFilters } from './types'

const route = getRouteApi('/_authenticated/dashboard/$section')

type AnalyticsView = 'overview' | 'perf'

const ANALYTICS_VIEWS: { id: AnalyticsView; labelKey: string }[] = [
  { id: 'overview', labelKey: 'Overview' },
  { id: 'perf', labelKey: 'Performance' },
]

const RANGE_PRESETS = [
  { days: 1, labelKey: '24 Hours' },
  { days: 7, labelKey: '7 Days' },
  { days: 30, labelKey: '30 Days' },
] as const

type RangePresetDays = (typeof RANGE_PRESETS)[number]['days']

function presetFilters(
  days: RangePresetDays,
  username?: string
): DashboardFilters {
  const end = new Date()
  return {
    start_timestamp: new Date(end.getTime() - days * 24 * 3600 * 1000),
    end_timestamp: end,
    time_granularity: days === 1 ? 'hour' : 'day',
    username,
  }
}

const PERFORMANCE_METRIC_FALLBACK_KEYS = [
  'success-rate',
  'average-latency',
  'throughput',
] as const
const PERFORMANCE_MODEL_FALLBACK_KEYS = [
  'primary-model',
  'secondary-model',
] as const

const LazyModelAnalyticsOverview = lazy(() =>
  import('./components/models/model-analytics-overview').then((m) => ({
    default: m.ModelAnalyticsOverview,
  }))
)

const LazyPerformanceOverview = lazy(() =>
  import('./components/models/performance-overview').then((m) => ({
    default: m.PerformanceOverview,
  }))
)

const LazyUserCharts = lazy(() =>
  import('./components/users/user-charts').then((m) => ({
    default: m.UserCharts,
  }))
)

const LazyFlowCharts = lazy(() =>
  import('./components/flow/flow-charts').then((m) => ({
    default: m.FlowCharts,
  }))
)

function ModelChartsFallback() {
  return (
    <div className='bg-card overflow-hidden rounded-2xl border shadow-xs'>
      <div className='flex items-center justify-between border-b px-4 py-3 sm:px-5'>
        <Skeleton className='h-5 w-32' />
        <Skeleton className='h-8 w-72' />
      </div>
      <div className='h-96 p-2'>
        <Skeleton className='h-full w-full' />
      </div>
    </div>
  )
}

function PerformanceOverviewFallback() {
  return (
    <div className='bg-card overflow-hidden rounded-2xl border shadow-xs'>
      <div className='flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-5'>
        <div className='flex items-center gap-2'>
          <Skeleton className='h-4 w-24' />
        </div>
        {PERFORMANCE_METRIC_FALLBACK_KEYS.map((key) => (
          <div key={key} className='flex items-center gap-1.5'>
            <Skeleton className='h-3 w-14' />
            <Skeleton className='h-4 w-16' />
          </div>
        ))}
        <div className='ml-auto flex items-center gap-2'>
          {PERFORMANCE_MODEL_FALLBACK_KEYS.map((key) => (
            <Skeleton key={key} className='h-5 w-28 rounded-full' />
          ))}
        </div>
      </div>
    </div>
  )
}

const SECTION_META: Record<DashboardSectionId, { titleKey: string }> = {
  overview: {
    titleKey: 'Overview',
  },
  models: {
    titleKey: 'Model Call Analytics',
  },
  flow: {
    titleKey: 'Flow',
  },
  users: {
    titleKey: 'User Analytics',
  },
}

export function Dashboard() {
  const { t } = useTranslation()
  const params = route.useParams()
  const userRole = useAuthStore((state) => state.auth.user?.role)
  const activeSection = (params.section ??
    DASHBOARD_DEFAULT_SECTION) as DashboardSectionId

  const [chartPreferences] = useState(() => getSavedChartPreferences())
  const [modelFilters, setModelFilters] = useState<DashboardFilters>(() =>
    buildDefaultDashboardFilters(getSavedChartPreferences())
  )
  const [userChartsFilters, setUserChartsFilters] = useState<UserChartsFilters>(
    () => {
      const granularity = getSavedGranularity()
      return {
        timeGranularity: granularity,
        selectedRange: getDefaultDays(granularity),
        topUserLimit: 10,
      }
    }
  )
  const [flowSensitiveVisible, setFlowSensitiveVisible] = useState(true)
  const [analyticsView, setAnalyticsView] = useState<AnalyticsView>('overview')
  const [modelRangeDays, setModelRangeDays] = useState<RangePresetDays | null>(
    7
  )
  const [modelRangeFilters, setModelRangeFilters] = useState<DashboardFilters>(
    () => presetFilters(7)
  )

  const handleFilterChange = useCallback((filters: DashboardFilters) => {
    setModelFilters(filters)
  }, [])

  const handleModelRangeFilterChange = useCallback(
    (filters: DashboardFilters) => {
      setModelRangeDays(null)
      setModelRangeFilters(filters)
    },
    []
  )

  const handleResetFilters = useCallback(() => {
    setModelFilters(buildDefaultDashboardFilters(chartPreferences))
  }, [chartPreferences])

  const meta = SECTION_META[activeSection] ?? SECTION_META.overview
  const isAdmin = Boolean(userRole && userRole >= ROLE.ADMIN)
  const modelActions =
    activeSection === 'models' ? (
      <>
        <div
          role='group'
          aria-label={t('Time range')}
          className='bg-muted inline-flex h-8 rounded-lg p-0.5'
        >
          {RANGE_PRESETS.map((preset) => {
            const active = modelRangeDays === preset.days
            return (
              <button
                key={preset.days}
                type='button'
                aria-pressed={active}
                onClick={() => {
                  setModelRangeDays(preset.days)
                  setModelRangeFilters(
                    presetFilters(preset.days, modelRangeFilters.username)
                  )
                }}
                className={cn(
                  'rounded-md px-3 text-xs font-medium transition-colors',
                  active
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t(preset.labelKey)}
              </button>
            )
          })}
        </div>
        <ModelsFilter
          preferences={chartPreferences}
          currentFilters={modelRangeFilters}
          onFilterChange={handleModelRangeFilterChange}
          onReset={() => {
            setModelRangeDays(7)
            setModelRangeFilters(presetFilters(7))
          }}
        />
      </>
    ) : null
  const flowActions =
    activeSection === 'flow' ? (
      <>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant='ghost'
                size='icon'
                onClick={() => setFlowSensitiveVisible((prev) => !prev)}
                aria-label={
                  flowSensitiveVisible
                    ? t('Hide sensitive data')
                    : t('Show sensitive data')
                }
                className='text-muted-foreground hover:text-foreground size-8'
              />
            }
          >
            {flowSensitiveVisible ? <Eye /> : <EyeOff />}
          </TooltipTrigger>
          <TooltipContent>
            {flowSensitiveVisible
              ? t('Hide sensitive data')
              : t('Show sensitive data')}
          </TooltipContent>
        </Tooltip>
        <ModelsFilter
          preferences={chartPreferences}
          currentFilters={modelFilters}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
          titleKey='Flow Filters'
          descriptionKey='Filter the traffic flow view by time range and user.'
        />
      </>
    ) : null
  const sectionActions = modelActions ?? flowActions
  let pageTitle: ReactNode = t(meta.titleKey)
  if (activeSection === 'models') pageTitle = t('Usage')
  if (activeSection === 'flow') pageTitle = t('Cost')
  if (activeSection === 'overview') pageTitle = <OverviewGreeting />

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        {activeSection === 'overview' ? (
          <>
            <Button
              variant='secondary'
              className='rounded-lg'
              render={<Link to='/wallet' />}
            >
              {t('Top up')}
            </Button>
            <Button className='rounded-lg' render={<Link to='/keys' />}>
              <Plus data-icon='inline-start' />
              {t('Create API Key')}
            </Button>
          </>
        ) : null}
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className='space-y-5'>
          {activeSection === 'flow' && sectionActions != null && (
            <div className='flex flex-wrap items-center justify-end gap-1.5 sm:gap-2'>
              {sectionActions}
            </div>
          )}
          {activeSection === 'overview' && <OverviewDashboard />}
          {activeSection === 'models' && (
            <>
              <div className='flex flex-wrap items-end justify-between gap-3 border-b'>
                <div
                  role='tablist'
                  aria-label={t('Analytics view')}
                  className='flex gap-6'
                >
                  {ANALYTICS_VIEWS.map((view) => {
                    const selected = analyticsView === view.id
                    return (
                      <button
                        key={view.id}
                        type='button'
                        role='tab'
                        aria-selected={selected}
                        onClick={() => setAnalyticsView(view.id)}
                        className={cn(
                          'focus-visible:ring-ring/40 -mb-px min-h-11 border-b-2 px-0.5 text-sm transition-colors outline-none focus-visible:ring-2',
                          selected
                            ? 'border-foreground text-foreground font-semibold'
                            : 'text-muted-foreground hover:text-foreground border-transparent font-medium'
                        )}
                      >
                        {t(view.labelKey)}
                      </button>
                    )
                  })}
                </div>
                {sectionActions != null && (
                  <div className='flex shrink-0 flex-wrap items-center gap-1.5 pb-2 sm:gap-2'>
                    {sectionActions}
                  </div>
                )}
              </div>
              {analyticsView === 'overview' && (
                <FadeIn>
                  <Suspense fallback={<ModelChartsFallback />}>
                    <LazyModelAnalyticsOverview
                      filters={modelRangeFilters}
                      isAdmin={isAdmin}
                    />
                  </Suspense>
                </FadeIn>
              )}
              {analyticsView === 'perf' && (
                <>
                  <FadeIn>
                    <ModelPerformanceTable />
                  </FadeIn>
                  {isAdmin && (
                    <FadeIn delay={0.05}>
                      <Suspense fallback={<PerformanceOverviewFallback />}>
                        <LazyPerformanceOverview />
                      </Suspense>
                    </FadeIn>
                  )}
                </>
              )}
            </>
          )}
          {activeSection === 'users' && (
            <FadeIn>
              <Suspense fallback={<ModelChartsFallback />}>
                <LazyUserCharts
                  filters={userChartsFilters}
                  onFiltersChange={setUserChartsFilters}
                />
              </Suspense>
            </FadeIn>
          )}
          {activeSection === 'flow' && (
            <FadeIn>
              <Suspense fallback={<ModelChartsFallback />}>
                <LazyFlowCharts
                  filters={modelFilters}
                  sensitiveVisible={flowSensitiveVisible}
                />
              </Suspense>
            </FadeIn>
          )}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
