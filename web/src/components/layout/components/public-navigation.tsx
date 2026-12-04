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
import { Link } from '@tanstack/react-router'

import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { cn } from '@/lib/utils'

import type { TopNavLink } from '../types'

/** Brand bar entry: indigo underline rail marks the active route. */
const NAV_LINK_CLASS = cn(
  'relative inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap',
  'text-muted-foreground transition-colors outline-none select-none',
  'hover:text-foreground hover:bg-accent/60 focus-visible:ring-ring/40 focus-visible:ring-2',
  'data-active:text-foreground',
  'after:bg-primary after:absolute after:inset-x-3 after:-bottom-[calc((var(--app-header-height,3.5rem)-2.25rem)/2)] after:h-0.5 after:rounded-full after:opacity-0 after:transition-opacity',
  'data-active:after:opacity-100'
)

interface PublicNavigationProps {
  /**
   * Custom navigation links
   * If not provided, will use dynamic links from backend or defaults
   */
  links?: TopNavLink[]
  /**
   * Additional className
   */
  className?: string
}

/**
 * Public navigation component that matches Launch UI template styling
 * Used in PublicHeader for desktop navigation
 */
export function PublicNavigation({
  links: providedLinks,
  className,
}: PublicNavigationProps = {}) {
  // Use the same logic as AppHeader: prioritize dynamic links from backend
  const dynamicLinks = useTopNavLinks()
  const links = providedLinks ?? dynamicLinks

  return (
    <nav className={cn('hidden items-center gap-0.5 md:flex', className)}>
      {links.map((link) => {
        // Handle external links
        if (link.external) {
          return (
            <a
              key={`${link.href}-${link.title}`}
              href={link.href}
              target='_blank'
              rel={
                link.nofollow
                  ? 'noopener noreferrer nofollow'
                  : 'noopener noreferrer'
              }
              className={cn(
                NAV_LINK_CLASS,
                link.disabled && 'pointer-events-none opacity-50'
              )}
            >
              {link.title}
            </a>
          )
        }
        // Handle internal links
        return (
          <Link
            key={`${link.href}-${link.title}`}
            to={link.href}
            rel={link.nofollow ? 'nofollow' : undefined}
            activeProps={{ 'data-active': true }}
            className={cn(
              NAV_LINK_CLASS,
              link.disabled && 'pointer-events-none opacity-50'
            )}
          >
            {link.title}
          </Link>
        )
      })}
    </nav>
  )
}
