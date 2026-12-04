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

import {
  getSuccessRateLevel,
  type SuccessRateLevel,
} from '@/features/performance-metrics/lib/format'
import { cn } from '@/lib/utils'

export type ModelPerfBadgeData = {
  avg_latency_ms: number
  success_rate: number
  avg_tps: number
  /** Oldest first; one value per perf-metrics bucket with traffic. */
  recent_success_rates?: number[]
}

/** Fixed slot count so every card's health track has the same rhythm. */
const HEALTH_SLOTS = 24

const TICK_CLASS: Record<SuccessRateLevel, string> = {
  excellent: 'bg-emerald-500',
  good: 'bg-emerald-400/80',
  warning: 'bg-amber-400',
  critical: 'bg-red-500',
  unknown: 'bg-muted-foreground/30',
}

/**
 * Thin tick track of recent perf buckets, newest on the right, with the
 * overall success rate above it. Empty slots keep tracks the same width.
 */
export function ModelHealthTrack(props: {
  perf?: ModelPerfBadgeData
  /** Bars only, sized for a card footer; the rate moves to the tooltip. */
  compact?: boolean
}) {
  const { t } = useTranslation()
  const rates = (props.perf?.recent_success_rates ?? [])
    .filter((rate) => Number.isFinite(rate))
    .slice(-HEALTH_SLOTS)
  const healthy = rates.filter((rate) => rate >= 90).length
  const ticks = [
    ...Array.from({ length: HEALTH_SLOTS - rates.length }, (_, slot) => ({
      id: `empty-${slot}`,
      rate: null,
    })),
    ...rates.map((rate, slot) => ({ id: `bucket-${slot}`, rate })),
  ]
  const successRate =
    props.perf && Number.isFinite(props.perf.success_rate)
      ? `${props.perf.success_rate.toFixed(2)}%`
      : '—'

  const track = (
    <div
      role='img'
      aria-label={t('{{healthy}} of {{total}} recent periods healthy', {
        healthy,
        total: rates.length,
      })}
      title={props.compact ? `${t('Recent health')} ${successRate}` : undefined}
      className={cn(
        'flex justify-between',
        props.compact ? 'h-3.5 w-[5.5rem] gap-px' : 'h-4'
      )}
    >
      {(props.compact ? ticks.slice(-16) : ticks).map((tick) => (
        <span
          key={tick.id}
          title={
            props.compact || tick.rate == null
              ? undefined
              : `${tick.rate.toFixed(1)}%`
          }
          className={cn(
            'rounded-[1px]',
            props.compact ? 'w-[2.5px]' : 'w-[3px]',
            tick.rate == null
              ? 'bg-muted-foreground/15'
              : TICK_CLASS[getSuccessRateLevel(tick.rate)]
          )}
        />
      ))}
    </div>
  )

  if (props.compact) return track

  return (
    <div className='flex w-[11.5rem] shrink-0 flex-col gap-1.5'>
      <div className='text-muted-foreground flex items-center justify-between text-xs'>
        <span>{t('Recent health')}</span>
        <span className='text-foreground font-medium tabular-nums'>
          {successRate}
        </span>
      </div>
      {track}
    </div>
  )
}
