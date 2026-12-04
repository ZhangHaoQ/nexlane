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
import { Link, useLocation } from '@tanstack/react-router'

import { cn } from '@/lib/utils'

import { checkIsActive } from '../lib/url-utils'
import type { NavLink } from '../types'

/**
 * Shared look for brand bar entries. Active entries carry an indigo
 * underline rail instead of a filled pill so the bar reads as editorial
 * navigation rather than a toolbar.
 */
export const workspaceNavLinkClassName = cn(
  'relative inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap',
  'text-muted-foreground transition-colors outline-none select-none',
  'hover:text-foreground hover:bg-accent/60 focus-visible:ring-ring/40 focus-visible:ring-2',
  'data-active:text-foreground',
  'after:bg-primary after:absolute after:inset-x-3 after:-bottom-[calc((var(--app-header-height,3.5rem)-2.25rem)/2)] after:h-0.5 after:rounded-full after:opacity-0 after:transition-opacity',
  'data-active:after:opacity-100'
)

type WorkspaceNavLinkProps = {
  item: NavLink
  onNavigate?: () => void
}

export function WorkspaceNavLink(props: WorkspaceNavLinkProps) {
  const href = useLocation({ select: (location) => location.href })
  const active = checkIsActive(href, props.item)

  return (
    <Link
      to={props.item.url}
      onClick={props.onNavigate}
      className={workspaceNavLinkClassName}
      data-active={active || undefined}
      aria-current={active ? 'page' : undefined}
    >
      {props.item.icon && (
        <props.item.icon className='size-4 lg:hidden' aria-hidden='true' />
      )}
      <span>{props.item.title}</span>
    </Link>
  )
}
