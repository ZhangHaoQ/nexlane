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

type LaneFieldProps = {
  className?: string
  /** Where the lanes converge. */
  direction?: 'right' | 'left'
  /** Add the indigo glow blob near the vanishing point. */
  glow?: boolean
}

const LANES = [0.04, 0.08, 0.14, 0.22, 0.14, 0.08, 0.04] as const

/**
 * Perspective lane field: parallel lanes converging toward a vanishing
 * point. Purely decorative; place it absolutely inside a `relative` box.
 * The lanes are masked to the outer edge so they never run through text.
 */
export function LaneField(props: LaneFieldProps) {
  const flip = props.direction === 'left'
  return (
    <div
      aria-hidden='true'
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden',
        props.className
      )}
    >
      {props.glow && (
        <div className='bg-brand-glow absolute top-[-12rem] left-1/2 h-[34rem] w-[min(72rem,120%)] -translate-x-1/2 rounded-[50%] opacity-60 blur-3xl' />
      )}
      <svg
        viewBox='0 0 1440 720'
        preserveAspectRatio='xMidYMid slice'
        className={cn(
          'absolute inset-0 size-full [mask-image:linear-gradient(to_right,transparent_58%,black_92%)]',
          flip && '-scale-x-100'
        )}
        fill='none'
        stroke='var(--primary)'
        strokeWidth='1.25'
      >
        {LANES.map((opacity, index) => {
          const y = 120 + index * 80
          const spread = (index - 3) * 22
          return (
            <path
              key={y}
              d={`M-40 ${y + spread * 3} C 520 ${y + spread * 2}, 980 ${y + spread * 0.6}, 1480 ${y - spread * 0.2}`}
              strokeOpacity={opacity}
              strokeDasharray={index === 3 ? '0' : '14 22'}
            />
          )
        })}
      </svg>
    </div>
  )
}
