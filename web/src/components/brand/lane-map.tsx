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
import { cn } from '@/lib/utils'

type LaneMapProps = {
  className?: string
  /** Labels for the inbound nodes (model providers). */
  sources?: readonly string[]
  /** Labels for the outbound nodes (your apps). */
  destinations?: readonly string[]
}

const DEFAULT_SOURCES = [
  'OpenAI',
  'Claude',
  'Gemini',
  'DeepSeek',
  'Qwen',
  'Llama',
]
const DEFAULT_DESTINATIONS = ['Web app', 'Agents', 'Batch jobs']

/**
 * Hero illustration: provider lanes merge into one Nexlane lane, which fans
 * out to the apps that consume it. Lanes animate with a flowing dash; the
 * animation is disabled under `prefers-reduced-motion`.
 */
export function LaneMap(props: LaneMapProps) {
  const sources = props.sources ?? DEFAULT_SOURCES
  const destinations = props.destinations ?? DEFAULT_DESTINATIONS
  const width = 920
  const height = 420
  const hubX = 460
  const hubY = height / 2
  const sourceX = 150
  const destX = 770

  const sourceY = (index: number) =>
    hubY + (index - (sources.length - 1) / 2) * 58
  const destY = (index: number) =>
    hubY + (index - (destinations.length - 1) / 2) * 96

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role='img'
      aria-label='Model providers routed through one Nexlane lane to your apps'
      className={cn('h-auto w-full', props.className)}
      fill='none'
    >
      <defs>
        <linearGradient id='lane-in' x1='0' x2='1' y1='0' y2='0'>
          <stop offset='0' stopColor='var(--primary)' stopOpacity='0.15' />
          <stop offset='1' stopColor='var(--primary)' stopOpacity='0.9' />
        </linearGradient>
        <linearGradient id='lane-out' x1='0' x2='1' y1='0' y2='0'>
          <stop offset='0' stopColor='var(--primary)' stopOpacity='0.9' />
          <stop offset='1' stopColor='var(--brand-cyan)' stopOpacity='0.6' />
        </linearGradient>
        <radialGradient id='lane-hub-glow'>
          <stop offset='0' stopColor='var(--primary)' stopOpacity='0.35' />
          <stop offset='1' stopColor='var(--primary)' stopOpacity='0' />
        </radialGradient>
      </defs>

      <circle cx={hubX} cy={hubY} r='150' fill='url(#lane-hub-glow)' />

      {sources.map((label, index) => {
        const y = sourceY(index)
        const d = `M${sourceX + 36} ${y} C ${sourceX + 180} ${y}, ${hubX - 180} ${hubY}, ${hubX - 46} ${hubY}`
        return (
          <g key={label}>
            <path
              d={d}
              stroke='var(--border)'
              strokeWidth='10'
              strokeLinecap='round'
            />
            <path
              d={d}
              stroke='url(#lane-in)'
              strokeWidth='2.5'
              strokeLinecap='round'
              strokeDasharray='10 18'
              className='lane-flow'
            />
            <rect
              x={sourceX - 104}
              y={y - 18}
              width='140'
              height='36'
              rx='18'
              fill='var(--card)'
              stroke='var(--border)'
            />
            <circle cx={sourceX - 80} cy={y} r='5' fill='var(--chart-2)' />
            <text
              x={sourceX - 64}
              y={y + 4.5}
              fontSize='13'
              fontWeight='600'
              fill='var(--foreground)'
              fontFamily='var(--font-sans)'
            >
              {label}
            </text>
          </g>
        )
      })}

      {destinations.map((label, index) => {
        const y = destY(index)
        const d = `M${hubX + 46} ${hubY} C ${hubX + 180} ${hubY}, ${destX - 160} ${y}, ${destX - 40} ${y}`
        return (
          <g key={label}>
            <path
              d={d}
              stroke='var(--border)'
              strokeWidth='10'
              strokeLinecap='round'
            />
            <path
              d={d}
              stroke='url(#lane-out)'
              strokeWidth='2.5'
              strokeLinecap='round'
              strokeDasharray='10 18'
              className='lane-flow'
            />
            <rect
              x={destX - 36}
              y={y - 18}
              width='128'
              height='36'
              rx='18'
              fill='var(--card)'
              stroke='var(--border)'
            />
            <circle cx={destX - 12} cy={y} r='5' fill='var(--brand-amber)' />
            <text
              x={destX + 4}
              y={y + 4.5}
              fontSize='13'
              fontWeight='600'
              fill='var(--foreground)'
              fontFamily='var(--font-sans)'
            >
              {label}
            </text>
          </g>
        )
      })}

      <g transform={`translate(${hubX - 40} ${hubY - 40})`}>
        <rect width='80' height='80' rx='22' fill='var(--primary)' />
        <g
          stroke='var(--primary-foreground)'
          strokeWidth='5.5'
          strokeLinecap='round'
          strokeLinejoin='round'
          transform='translate(16 16) scale(1.5)'
        >
          <path d='M7 10.5c6 0 6 5.5 12 5.5' />
          <path d='M7 21.5c6 0 6-5.5 12-5.5h7' />
          <path d='M22.5 12 26.5 16l-4 4' />
        </g>
      </g>
      <text
        x={hubX}
        y={hubY + 70}
        textAnchor='middle'
        fontSize='13'
        fontWeight='700'
        letterSpacing='0.12em'
        fill='var(--muted-foreground)'
        fontFamily='var(--font-sans)'
      >
        ONE LANE
      </text>
    </svg>
  )
}
