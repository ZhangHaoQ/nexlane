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
import { Link, Outlet, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { getSystemSettingsNavGroups } from '@/components/layout/config/system-settings.config'
import { checkIsActive } from '@/components/layout/lib/url-utils'
import type { NavCollapsible } from '@/components/layout/types'
import { cn } from '@/lib/utils'

/**
 * System settings workspace: a sticky settings index on the left, the
 * active section on the right. Replaces the former sidebar drill-in view.
 */
export function SystemSettings() {
  const { t } = useTranslation()
  const href = useLocation({ select: (location) => location.href })
  const groups = getSystemSettingsNavGroups(t)

  return (
    <div className='flex min-h-0 flex-1 overflow-hidden'>
      <aside className='border-border/60 hidden w-64 shrink-0 overflow-y-auto border-r px-4 py-6 lg:block'>
        <p className='font-display text-foreground px-2 pb-4 text-lg font-bold'>
          {t('System Administration')}
        </p>
        <nav
          aria-label={t('System Administration')}
          className='flex flex-col gap-5'
        >
          {groups.flatMap((group) =>
            group.items.map((item) => {
              const section = item as NavCollapsible
              return (
                <div key={section.title}>
                  <p className='text-muted-foreground flex items-center gap-2 px-2 pb-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase'>
                    {section.icon && (
                      <section.icon className='size-3.5' aria-hidden='true' />
                    )}
                    {section.title}
                  </p>
                  <ul className='flex flex-col gap-0.5'>
                    {section.items.map((entry) => {
                      const active = checkIsActive(href, entry)
                      return (
                        <li key={String(entry.url)}>
                          <Link
                            to={entry.url}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                              'flex h-8 items-center rounded-lg px-2 text-sm transition-colors',
                              active
                                ? 'bg-primary/10 text-primary font-medium'
                                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                            )}
                          >
                            <span className='truncate'>{entry.title}</span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })
          )}
        </nav>
      </aside>
      <div className='flex min-h-0 flex-1 flex-col overflow-hidden'>
        <Outlet />
      </div>
    </div>
  )
}
