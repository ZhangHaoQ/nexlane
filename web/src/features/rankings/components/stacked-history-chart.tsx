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
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

import {
  buildStackedHistoryData,
  type StackedHistoryPoint,
} from '../lib/stacked-history'

/*
  Visual language adapted from the Bencho "Stacked bars" block
  (https://bencho.dev/blocks/stacked-bars, MIT, Copyright (c) 2026 Lorenzo
  Cabra): every segment is its own rounded piece with air between them, the
  bars grow out of the baseline the first time they are seen, and running the
  pointer along the plot rings one column, mixes the others toward the card
  and glides a tooltip beside it.
*/

export type StackedHistorySeries = {
  name: string
  color: string
}

type StackedHistoryChartProps = {
  ariaLabel: string
  points: StackedHistoryPoint[]
  series: StackedHistorySeries[]
  formatValue: (value: number) => string
  formatAxisValue: (value: number) => string
  overflowLabel: (count: number) => string
  fixedMaximum?: number
}

const MAX_VISIBLE_LABELS = 6
const MAX_LEGEND_ITEMS = 8
const MAX_TOOLTIP_ROWS = 4
const SEGMENT_GAP_PX = 2
const TOOLTIP_WIDTH_PX = 176
const SPRING = { type: 'spring', stiffness: 380, damping: 34 } as const
const FALLBACK_COLOR = '#94a3b8'

export function StackedHistoryChart(props: StackedHistoryChartProps) {
  const reduceMotion = useReducedMotion()
  const chart = useMemo(
    () =>
      buildStackedHistoryData(
        props.points,
        props.series.map((series) => series.name),
        props.fixedMaximum
      ),
    [props.fixedMaximum, props.points, props.series]
  )
  const colourMap = useMemo(
    () => new Map(props.series.map((series) => [series.name, series.color])),
    [props.series]
  )
  const visibleSeries = props.series.filter((series) =>
    chart.buckets.some((bucket) =>
      bucket.segments.some((segment) => segment.series === series.name)
    )
  )
  const bucketCount = chart.buckets.length
  const labelInterval = Math.max(1, Math.ceil(bucketCount / MAX_VISIBLE_LABELS))
  const minimumPlotWidth = Math.max(280, bucketCount * 28)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const plotRef = useRef<HTMLDivElement | null>(null)
  const [seen, setSeen] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [activeSeries, setActiveSeries] = useState<string | null>(null)
  const [plotWidth, setPlotWidth] = useState(0)

  // Grow in once, the first time the chart is on screen.
  useEffect(() => {
    const element = rootRef.current
    if (!element || seen) return
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [seen])

  useEffect(() => {
    const element = plotRef.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setPlotWidth(entry.contentRect.width)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const pickColumn = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = plotRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || bucketCount === 0) return
    const index = Math.floor(
      ((event.clientX - rect.left) / rect.width) * bucketCount
    )
    setActiveIndex(Math.max(0, Math.min(bucketCount - 1, index)))
  }

  const activeBucket =
    activeIndex !== null ? (chart.buckets[activeIndex] ?? null) : null
  const columnWidth = bucketCount > 0 ? plotWidth / bucketCount : 0
  const activeStackPercent = activeBucket
    ? Math.min(100, (activeBucket.total / chart.maximum) * 100)
    : 0

  // Beside the column: to the right while it fits, otherwise to the left.
  let tooltipX = 0
  if (activeIndex !== null) {
    const columnLeft = activeIndex * columnWidth
    const right = columnLeft + columnWidth + 4
    tooltipX =
      right + TOOLTIP_WIDTH_PX <= plotWidth ||
      columnLeft - 4 - TOOLTIP_WIDTH_PX < 0
        ? Math.min(Math.max(0, plotWidth - TOOLTIP_WIDTH_PX), right)
        : columnLeft - 4 - TOOLTIP_WIDTH_PX
  }

  const tooltipRows = activeBucket
    ? [...activeBucket.segments]
        .sort((a, b) => b.value - a.value)
        .slice(0, MAX_TOOLTIP_ROWS)
    : []
  const isScrubbing = activeBucket !== null
  const growTransition = reduceMotion
    ? undefined
    : 'height 600ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms ease'

  return (
    <div ref={rootRef} className='select-none'>
      <div className='mt-4 grid grid-cols-[3rem_minmax(0,1fr)] gap-x-2'>
        <div aria-hidden className='relative h-56'>
          {chart.ticks.map((tick, index) => (
            <span
              key={tick}
              className='text-muted-foreground/80 absolute right-0 -translate-y-1/2 font-mono text-[10px] tabular-nums'
              style={{ bottom: `${(index / (chart.ticks.length - 1)) * 100}%` }}
            >
              {props.formatAxisValue(tick)}
            </span>
          ))}
        </div>

        <div className='overflow-x-auto pb-1'>
          <div style={{ minWidth: minimumPlotWidth }}>
            <div
              ref={plotRef}
              role='img'
              aria-label={props.ariaLabel}
              className='relative h-56 cursor-crosshair touch-none'
              onPointerDown={(event) => {
                try {
                  event.currentTarget.setPointerCapture(event.pointerId)
                } catch {
                  // Synthetic events cannot be captured.
                }
                pickColumn(event)
              }}
              onPointerMove={pickColumn}
              onPointerUp={(event) => {
                try {
                  event.currentTarget.releasePointerCapture(event.pointerId)
                } catch {
                  // Synthetic events cannot be captured.
                }
                if (event.pointerType !== 'mouse') setActiveIndex(null)
              }}
              onPointerCancel={() => setActiveIndex(null)}
              onPointerLeave={() => setActiveIndex(null)}
            >
              <div aria-hidden className='absolute inset-0'>
                {chart.ticks.map((tick, index) => (
                  <span
                    key={tick}
                    className={cn(
                      'absolute inset-x-0 border-t',
                      index === 0 ? 'border-border' : 'border-border/40'
                    )}
                    style={{
                      bottom: `${(index / (chart.ticks.length - 1)) * 100}%`,
                    }}
                  />
                ))}
              </div>

              <div aria-hidden className='absolute inset-0 flex items-end'>
                {chart.buckets.map((bucket, bucketIndex) => {
                  const isActive = activeIndex === bucketIndex
                  return (
                    <div
                      key={bucket.key}
                      className='flex h-full min-w-0 flex-1 justify-center'
                    >
                      <div
                        className='flex h-full w-[64%] max-w-9 min-w-1.5 flex-col-reverse'
                        style={{ gap: SEGMENT_GAP_PX }}
                      >
                        {bucket.segments.map((segment) => {
                          const color =
                            colourMap.get(segment.series) ?? FALLBACK_COLOR
                          const stepBack =
                            (isScrubbing && !isActive) ||
                            (activeSeries !== null &&
                              activeSeries !== segment.series)
                          return (
                            <span
                              key={segment.series}
                              className='block shrink-0 rounded-[3px]'
                              style={{
                                // Step back by mixing toward the card, never fading.
                                backgroundColor: stepBack
                                  ? `color-mix(in srgb, ${color} 34%, var(--card))`
                                  : color,
                                height: seen
                                  ? `max(2px, calc(${segment.heightPercent}% - ${SEGMENT_GAP_PX}px))`
                                  : 0,
                                transition: growTransition,
                                transitionDelay: reduceMotion
                                  ? undefined
                                  : `${bucketIndex * 14}ms, 0ms`,
                              }}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Ring round the column under the pointer. */}
              <motion.span
                aria-hidden
                className='border-muted-foreground/70 pointer-events-none absolute bottom-[-4px] rounded-[6px] border-[1.5px]'
                initial={false}
                animate={{
                  opacity: isScrubbing ? 1 : 0,
                  left:
                    (activeIndex ?? 0) * columnWidth + columnWidth * 0.18 - 4,
                  width: columnWidth * 0.64 + 8,
                  height: `calc(${activeStackPercent}% + 8px)`,
                }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { ...SPRING, opacity: { duration: 0.16 } }
                }
              />

              <motion.div
                aria-hidden
                className='bg-popover text-popover-foreground pointer-events-none absolute top-0 left-0 z-10 flex flex-col gap-1 rounded-[10px] border px-2.5 py-2 text-xs shadow-[0_12px_32px_-16px_rgb(0_0_0/0.45)]'
                style={{ width: TOOLTIP_WIDTH_PX }}
                initial={false}
                animate={{ opacity: isScrubbing ? 1 : 0, x: tooltipX }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { ...SPRING, opacity: { duration: 0.16 } }
                }
              >
                {activeBucket ? (
                  <>
                    <div className='text-muted-foreground mb-0.5 flex items-center justify-between gap-2 whitespace-nowrap'>
                      <span className='truncate'>{activeBucket.label}</span>
                      <b className='text-foreground font-mono font-medium tabular-nums'>
                        {props.formatValue(activeBucket.total)}
                      </b>
                    </div>
                    {tooltipRows.map((segment) => (
                      <div
                        key={segment.series}
                        className='flex items-center gap-1.5 whitespace-nowrap'
                      >
                        <i
                          className='size-2 shrink-0 rounded-[2px]'
                          style={{
                            backgroundColor:
                              colourMap.get(segment.series) ?? FALLBACK_COLOR,
                          }}
                        />
                        <span className='text-muted-foreground min-w-0 flex-1 truncate'>
                          {segment.series}
                        </span>
                        <b className='font-mono font-normal tabular-nums'>
                          {props.formatValue(segment.value)}
                        </b>
                      </div>
                    ))}
                  </>
                ) : null}
              </motion.div>
            </div>

            <div aria-hidden className='mt-2 flex'>
              {chart.buckets.map((bucket, index) => {
                const showLabel =
                  index % labelInterval === 0 || index === bucketCount - 1
                return (
                  <span
                    key={bucket.key}
                    className={cn(
                      'min-w-0 flex-1 text-center text-[10px] tabular-nums transition-colors',
                      activeIndex === index
                        ? 'text-foreground'
                        : 'text-muted-foreground/70'
                    )}
                  >
                    {showLabel || activeIndex === index ? bucket.label : null}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <ul className='mt-4 flex flex-wrap gap-1.5 pl-14'>
        {visibleSeries.slice(0, MAX_LEGEND_ITEMS).map((series) => (
          <li key={series.name} className='min-w-0'>
            <span
              className={cn(
                'bg-muted/70 text-muted-foreground inline-flex max-w-52 min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors',
                activeSeries === series.name && 'bg-muted text-foreground'
              )}
              onPointerEnter={() => setActiveSeries(series.name)}
              onPointerLeave={() => setActiveSeries(null)}
            >
              <span
                aria-hidden
                className='size-2 shrink-0 rounded-[3px]'
                style={{ backgroundColor: series.color }}
              />
              <span className='truncate'>{series.name}</span>
            </span>
          </li>
        ))}
        {visibleSeries.length > MAX_LEGEND_ITEMS ? (
          <li className='text-muted-foreground self-center px-1 text-xs'>
            {props.overflowLabel(visibleSeries.length - MAX_LEGEND_ITEMS)}
          </li>
        ) : null}
      </ul>
    </div>
  )
}
