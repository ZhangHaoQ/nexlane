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
import { useTranslation } from 'react-i18next'

import { useWorkspaceNav } from '@/hooks/use-workspace-nav'
import { cn } from '@/lib/utils'

import { checkIsActive } from '../lib/url-utils'

// Playground already has its own top-level link in the shared header.
const TOP_LEVEL_URLS = new Set(['/playground'])

/**
 * Signed-in entry to the console. The console sidebar lists its pages, so the
 * header only needs one link, highlighted on any console or admin page.
 * Loaded lazily so anonymous visitors never download the workspace navigation.
 */
export function WorkspaceHeaderMenus(props: { triggerClassName: string }) {
  const { t } = useTranslation()
  const nav = useWorkspaceNav()
  const href = useLocation({ select: (location) => location.href })
  // Dashboard sections such as cost and user analytics are not nav items.
  const active =
    href.startsWith('/dashboard/') ||
    [...nav.primary, ...nav.admin].some(
      (item) =>
        !TOP_LEVEL_URLS.has(String(item.url)) && checkIsActive(href, item)
    )

  return (
    <Link
      to='/dashboard/$section'
      params={{ section: 'overview' }}
      data-active={active || undefined}
      className={props.triggerClassName}
    >
      {t('Console')}
    </Link>
  )
}

/** The same console and admin pages as a plain list for the mobile menu. */
export function WorkspaceMobileLinks(props: { onNavigate: () => void }) {
  const { t } = useTranslation()
  const nav = useWorkspaceNav()
  const href = useLocation({ select: (location) => location.href })
  const sections = [
    {
      title: t('Console'),
      items: nav.primary.filter(
        (item) => !TOP_LEVEL_URLS.has(String(item.url))
      ),
    },
    { title: t('Admin'), items: nav.admin },
  ].filter((section) => section.items.length > 0)

  return (
    <div className='mt-6 flex flex-col gap-6'>
      {sections.map((section) => (
        <div key={section.title} className='flex flex-col gap-1'>
          <p className='text-muted-foreground text-xs font-semibold tracking-[0.12em] uppercase'>
            {section.title}
          </p>
          {section.items.map((item) => (
            <Link
              key={String(item.url)}
              to={item.url}
              onClick={props.onNavigate}
              className={cn(
                'flex min-h-11 items-center gap-3 text-base',
                checkIsActive(href, item)
                  ? 'text-foreground font-medium'
                  : 'text-muted-foreground'
              )}
            >
              {item.icon && (
                <item.icon className='size-4 shrink-0' aria-hidden='true' />
              )}
              {item.title}
            </Link>
          ))}
        </div>
      ))}
    </div>
  )
}
