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
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import type { RankingPeriod } from '../types'

const PERIODS: { id: RankingPeriod; labelKey: string }[] = [
  { id: 'today', labelKey: 'Today' },
  { id: 'week', labelKey: 'Week' },
  { id: 'month', labelKey: 'Month' },
  { id: 'year', labelKey: 'Year' },
]

type RankingsHeroProps = {
  period: RankingPeriod
  onPeriodChange: (period: RankingPeriod) => void
  coverageLabel?: string | null
}

/**
 * Hero strip for the rankings page. Intentionally minimal — title +
 * subtitle + period tabs only.
 */
export function RankingsHero(props: RankingsHeroProps) {
  const { t } = useTranslation()

  return (
    <section className='space-y-6'>
      <div className='space-y-4'>
        <p className='text-primary text-xs font-semibold tracking-[0.14em] uppercase'>
          {t('Rankings')}
        </p>
        <h1 className='font-display text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.02] font-bold tracking-tight text-balance'>
          {t('Nexlane Model Usage Snapshot')}
        </h1>
        <p className='text-muted-foreground max-w-2xl text-lg leading-relaxed'>
          {t(
            'Review aggregate token usage recorded on Nexlane for the selected period. Treat this platform activity as a discovery signal, not a model quality benchmark or a wider-market ranking.'
          )}
        </p>
      </div>

      {/* Toggle buttons for the ranking period. */}
      <div
        role='group'
        aria-label={t('Period')}
        className='border-border/60 flex items-center border-b'
      >
        {PERIODS.map((p) => {
          const isActive = props.period === p.id
          return (
            <button
              key={p.id}
              type='button'
              aria-pressed={isActive}
              onClick={() => props.onPeriodChange(p.id)}
              className={cn(
                'focus-visible:ring-ring/40 relative -mb-px min-h-11 rounded-sm px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none',
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {t(p.labelKey)}
              <span
                aria-hidden
                className={cn(
                  'bg-primary absolute inset-x-3 -bottom-px h-0.5 rounded-full transition-opacity',
                  isActive ? 'opacity-100' : 'opacity-0'
                )}
              />
            </button>
          )
        })}
      </div>

      {props.coverageLabel ? (
        <p className='text-muted-foreground text-xs tabular-nums'>
          {t('Usage window: {{range}} (UTC)', {
            range: props.coverageLabel,
          })}
        </p>
      ) : null}
    </section>
  )
}
