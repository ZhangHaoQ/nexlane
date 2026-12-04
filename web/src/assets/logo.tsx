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
import { type SVGProps, useId } from 'react'

import { cn } from '@/lib/utils'

// The flowing N: two stems joined by a lane that curves from one into the
// other. Drawn on a 32-unit grid shared by the bare mark and the tile.
const LANE_PATH = 'M9.5 9.5C16.5 9.5 15.5 22.5 22.5 22.5'
const LEFT_STEM_PATH = 'M9.5 23V9.5'
const RIGHT_STEM_PATH = 'M22.5 22.5V9'

/**
 * Nexlane brand mark without a tile. Stroke-based so it inherits
 * `currentColor`; the lane is drawn lighter than the stems.
 */
export function Logo({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      id='nexlane-logo'
      viewBox='6 6 20 20'
      xmlns='http://www.w3.org/2000/svg'
      height='24'
      width='24'
      fill='none'
      stroke='currentColor'
      strokeWidth='3.6'
      strokeLinecap='round'
      className={cn('size-6', className)}
      {...props}
    >
      <title>Nexlane</title>
      <path d={LANE_PATH} strokeOpacity='0.42' />
      <path d={LEFT_STEM_PATH} />
      <path d={RIGHT_STEM_PATH} />
    </svg>
  )
}

/**
 * The mark in white on an indigo tile with a soft top highlight and a
 * hairline edge. Used in headers, footers and anywhere the mark stands alone.
 */
export function LogoTile({ className, ...props }: SVGProps<SVGSVGElement>) {
  const id = useId()
  const fillId = `${id}-fill`
  const glossId = `${id}-gloss`
  return (
    <svg
      viewBox='0 0 32 32'
      xmlns='http://www.w3.org/2000/svg'
      height='32'
      width='32'
      className={cn('size-8', className)}
      {...props}
    >
      <title>Nexlane</title>
      <defs>
        <linearGradient id={fillId} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='#8b8cff' />
          <stop offset='1' stopColor='#5b4fe0' />
        </linearGradient>
        <linearGradient id={glossId} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0' stopColor='#fff' stopOpacity='0.18' />
          <stop offset='0.5' stopColor='#fff' stopOpacity='0' />
        </linearGradient>
      </defs>
      <rect width='32' height='32' rx='8' fill={`url(#${fillId})`} />
      <rect width='32' height='32' rx='8' fill={`url(#${glossId})`} />
      <rect
        x='0.5'
        y='0.5'
        width='31'
        height='31'
        rx='7.5'
        fill='none'
        stroke='#fff'
        strokeOpacity='0.22'
      />
      <g fill='none' stroke='#fff' strokeWidth='3.6' strokeLinecap='round'>
        <path d={LANE_PATH} strokeOpacity='0.42' />
        <path d={LEFT_STEM_PATH} />
        <path d={RIGHT_STEM_PATH} />
      </g>
    </svg>
  )
}
