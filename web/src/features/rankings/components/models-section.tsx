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
import { BarChart3, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { getModelDisplayNames } from '@/lib/model-display-name'
import type { ModuleAccess } from '@/lib/nav-modules'

import { formatTokens } from '../lib/format'
import type { ModelHistorySeries, ModelRanking, RankingPeriod } from '../types'
import { ModelLeaderboard } from './model-leaderboard'
import { StackedHistoryChart } from './stacked-history-chart'

const PERIOD_DESCRIPTIONS: Record<RankingPeriod, string> = {
  today: 'Hourly token usage by model across the last 24 hours',
  week: 'Daily token usage by model during the selected week',
  month: 'Daily token usage by model across the past month',
  year: 'Weekly token usage by model across the past year',
}

// Same palette as the console charts, so a model keeps one colour across pages.
const MODEL_COLOURS = [
  '#6366f1',
  '#38bdf8',
  '#a78bfa',
  '#34d399',
  '#fbbf24',
  '#f472b6',
  '#2dd4bf',
  '#fb923c',
  '#818cf8',
  '#94a3b8',
]

type ModelsSectionProps = {
  history: ModelHistorySeries
  rows: ModelRanking[]
  period: RankingPeriod
  pricingAccess: ModuleAccess
}

/**
 * Combined "Top Models" card: a stacked bar chart showing token usage by
 * model over time, paired below with a two-column LLM Leaderboard. The
 * chart anchors the eye while the leaderboard provides the detailed key.
 */
export function ModelsSection(props: ModelsSectionProps) {
  const { t } = useTranslation()

  // Order points so the largest model appears at the bottom of every stack.
  const orderedPoints = useMemo(() => {
    const order = new Map(
      props.history.models.map((m, idx) => [m.name, idx] as const)
    )
    return [...props.history.points].sort((a, b) => {
      const tsCmp = a.ts.localeCompare(b.ts)
      if (tsCmp !== 0) return tsCmp
      return (order.get(a.model) ?? 999) - (order.get(b.model) ?? 999)
    })
  }, [props.history])

  const totalTokens = useMemo(
    () => props.rows.reduce((s, r) => s + r.total_tokens, 0),
    [props.rows]
  )
  // Series are keyed by the readable name, so the legend and tooltip read
  // "Doubao Seedance 2.0" instead of the raw ID.
  const seriesNames = useMemo(
    () => getModelDisplayNames(props.history.models.map((m) => m.name)),
    [props.history.models]
  )
  const chartPoints = useMemo(
    () =>
      orderedPoints.map((point) => ({
        bucket: point.ts,
        label: point.label,
        series: seriesNames.get(point.model) ?? point.model,
        value: point.tokens,
      })),
    [orderedPoints, seriesNames]
  )
  const chartSeries = useMemo(
    () =>
      props.history.models.map((model, index) => ({
        name: seriesNames.get(model.name) ?? model.name,
        color: MODEL_COLOURS[index % MODEL_COLOURS.length] ?? '#94a3b8',
      })),
    [props.history.models, seriesNames]
  )

  return (
    <section className='bg-card overflow-hidden rounded-lg border'>
      {/* Chart block ----------------------------------------------------- */}
      <header className='flex items-start justify-between gap-4 px-5 py-4'>
        <div className='min-w-0 flex-1'>
          <h2 className='text-foreground inline-flex items-center gap-2 text-base font-semibold'>
            <BarChart3 className='text-primary size-4' />
            {t('Top Models')}
          </h2>
          <p className='text-muted-foreground mt-1 text-sm'>
            {t(PERIOD_DESCRIPTIONS[props.period])}
          </p>
        </div>
        <div className='shrink-0 text-right'>
          <div className='text-foreground font-mono text-2xl font-semibold tabular-nums'>
            {formatTokens(totalTokens)}
          </div>
          <div className='text-muted-foreground/80 text-[10px] font-medium tracking-widest uppercase'>
            {t('tokens')}
          </div>
        </div>
      </header>

      <div className='px-5 pb-5'>
        {chartPoints.length > 0 ? (
          <StackedHistoryChart
            ariaLabel={`${t('Top Models')}. ${t(PERIOD_DESCRIPTIONS[props.period])}. ${formatTokens(totalTokens)} ${t('tokens')}.`}
            points={chartPoints}
            series={chartSeries}
            formatValue={formatTokens}
            formatAxisValue={formatTokens}
            overflowLabel={(count) =>
              t('+{{count}} more', {
                count,
              })
            }
          />
        ) : (
          <div className='text-muted-foreground flex h-60 items-center justify-center text-xs sm:h-72'>
            {t('No history data available')}
          </div>
        )}
      </div>

      {/* Leaderboard block ----------------------------------------------- */}
      <div className='border-t'>
        <header className='px-5 pt-4 pb-2'>
          <h3 className='text-foreground inline-flex items-center gap-2 text-sm font-semibold'>
            <Trophy className='size-3.5 text-amber-500' />
            {t('LLM Leaderboard')}
          </h3>
          <p className='text-muted-foreground/80 mt-0.5 text-xs'>
            {t('Compare the most popular models on the platform')}
          </p>
        </header>
        {props.rows.length === 0 ? (
          <div className='text-muted-foreground/80 px-5 py-8 text-center text-sm'>
            {t('No models match the selected filters')}
          </div>
        ) : (
          <div className='px-5 pt-1 pb-4'>
            <ModelLeaderboard
              rows={props.rows}
              pricingAccess={props.pricingAccess}
            />
          </div>
        )}
      </div>
    </section>
  )
}
