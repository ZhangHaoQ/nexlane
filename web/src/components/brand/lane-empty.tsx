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

export type LaneEmptyVariant = 'keys' | 'logs' | 'channels' | 'generic'

type LaneEmptyIllustrationProps = {
  variant?: LaneEmptyVariant
  className?: string
}

/**
 * Small lane-themed empty-state illustrations. Each variant keeps the same
 * three-lane stage and swaps the object sitting on the middle lane.
 */
export function LaneEmptyIllustration(props: LaneEmptyIllustrationProps) {
  const variant = props.variant ?? 'generic'
  return (
    <svg
      viewBox='0 0 200 140'
      aria-hidden='true'
      className={cn('h-auto w-40', props.className)}
      fill='none'
      strokeLinecap='round'
      strokeLinejoin='round'
    >
      <g stroke='var(--border)' strokeWidth='2'>
        <path d='M10 40 H190' strokeDasharray='6 10' />
        <path d='M10 70 H190' />
        <path d='M10 100 H190' strokeDasharray='6 10' />
      </g>
      <path
        d='M10 70 H120'
        stroke='var(--primary)'
        strokeWidth='2.5'
        strokeDasharray='8 12'
        className='lane-flow'
      />
      <g transform='translate(118 42)'>
        <rect
          width='56'
          height='56'
          rx='16'
          fill='var(--card)'
          stroke='var(--border)'
          strokeWidth='2'
        />
        {variant === 'keys' && (
          <g stroke='var(--primary)' strokeWidth='2.5'>
            <circle cx='22' cy='28' r='8' />
            <path d='M28 28h16M38 28v6M44 28v4' />
          </g>
        )}
        {variant === 'logs' && (
          <g stroke='var(--primary)' strokeWidth='2.5'>
            <path d='M16 20h24M16 28h24M16 36h14' />
          </g>
        )}
        {variant === 'channels' && (
          <g stroke='var(--primary)' strokeWidth='2.5'>
            <circle cx='28' cy='28' r='4' fill='var(--primary)' />
            <path d='M16 20c6 0 6 8 12 8M16 36c6 0 6-8 12-8M28 28h12' />
            <path d='M36 24l4 4-4 4' />
          </g>
        )}
        {variant === 'generic' && (
          <g stroke='var(--primary)' strokeWidth='2.5'>
            <path d='M16 22c6 0 6 6 12 6M16 34c6 0 6-6 12-6h12' />
            <path d='M36 24l4 4-4 4' />
          </g>
        )}
      </g>
      <circle cx='40' cy='70' r='4' fill='var(--chart-2)' />
      <circle cx='70' cy='70' r='4' fill='var(--brand-amber)' />
    </svg>
  )
}
