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
import { useMemo } from 'react'

import { cn } from '@/lib/utils'

import {
  buildStackedHistoryData,
  type StackedHistoryPoint,
} from '../lib/stacked-history'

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

export function StackedHistoryChart(props: StackedHistoryChartProps) {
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
  const labelInterval = Math.max(
    1,
    Math.ceil(chart.buckets.length / MAX_VISIBLE_LABELS)
  )
  const minimumPlotWidth = Math.max(280, chart.buckets.length * 42)

  return (
    <div>
      <div className='mt-4 grid grid-cols-[3rem_minmax(0,1fr)] gap-x-2'>
        <div aria-hidden className='relative h-56'>
          {chart.ticks.map((tick, index) => (
            <span
              key={tick}
              className='text-muted-foreground absolute right-0 -translate-y-1/2 font-mono text-[10px] tabular-nums'
              style={{ bottom: `${(index / (chart.ticks.length - 1)) * 100}%` }}
            >
              {props.formatAxisValue(tick)}
            </span>
          ))}
        </div>

        <div className='overflow-x-auto pb-1'>
          <div style={{ minWidth: minimumPlotWidth }}>
            <div
              role='img'
              aria-label={props.ariaLabel}
              className='relative h-56'
            >
              <div aria-hidden className='absolute inset-0'>
                {chart.ticks.map((tick, index) => (
                  <span
                    key={tick}
                    className='border-border/70 absolute inset-x-0 border-t border-dashed'
                    style={{
                      bottom: `${(index / (chart.ticks.length - 1)) * 100}%`,
                    }}
                  />
                ))}
              </div>

              <div
                aria-hidden
                className='absolute inset-0 flex items-end gap-2 px-3'
              >
                {chart.buckets.map((bucket) => (
                  <div
                    key={bucket.key}
                    className='flex h-full min-w-2 flex-1 items-center justify-end'
                  >
                    <div className='flex h-full w-[72%] max-w-10 min-w-2 flex-col-reverse justify-start'>
                      {bucket.segments.map((segment, segmentIndex) => (
                        <span
                          key={segment.series}
                          className={cn(
                            'block shrink-0 transition-opacity hover:opacity-80 motion-reduce:transition-none',
                            segmentIndex === bucket.segments.length - 1 &&
                              'rounded-t-[5px]'
                          )}
                          style={{
                            backgroundColor:
                              colourMap.get(segment.series) ?? '#94a3b8',
                            height: `${segment.heightPercent}%`,
                          }}
                          title={`${bucket.label} · ${segment.series}: ${props.formatValue(segment.value)}`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div aria-hidden className='mt-2 flex gap-2 px-3'>
              {chart.buckets.map((bucket, index) => {
                const showLabel =
                  index % labelInterval === 0 ||
                  index === chart.buckets.length - 1
                return (
                  <span
                    key={bucket.key}
                    className='text-muted-foreground min-w-2 flex-1 text-center text-[10px]'
                  >
                    {showLabel ? bucket.label : null}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <ul className='mt-3 flex flex-wrap gap-x-4 gap-y-2 pl-14'>
        {visibleSeries.slice(0, MAX_LEGEND_ITEMS).map((series) => (
          <li
            key={series.name}
            className='text-muted-foreground inline-flex min-w-0 items-center gap-1.5 text-xs'
          >
            <span
              aria-hidden
              className='size-2 shrink-0 rounded-sm'
              style={{ backgroundColor: series.color }}
            />
            <span className='max-w-44 truncate'>{series.name}</span>
          </li>
        ))}
        {visibleSeries.length > MAX_LEGEND_ITEMS ? (
          <li className='text-muted-foreground text-xs'>
            {props.overflowLabel(visibleSeries.length - MAX_LEGEND_ITEMS)}
          </li>
        ) : null}
      </ul>
    </div>
  )
}
