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
import type { ReactNode } from 'react'

type PublicPageTransitionProps = {
  children: ReactNode
  className?: string
}

/**
 * Public pages need one short entrance transition, not the full interactive
 * motion runtime used by authenticated tables, drawers, and route outlets.
 */
export function PublicPageTransition(props: PublicPageTransitionProps) {
  return (
    <div
      className={['public-page-transition', props.className]
        .filter(Boolean)
        .join(' ')}
    >
      {props.children}
    </div>
  )
}
