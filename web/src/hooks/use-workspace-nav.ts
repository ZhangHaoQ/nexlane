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
import { useTranslation } from 'react-i18next'

import type { NavGroup, NavLink } from '@/components/layout/types'
import { useRootNavGroups } from '@/hooks/use-sidebar-view'

/** Routes that stay reachable from page tabs or the profile menu instead. */
const HIDDEN_PRIMARY_URLS = new Set(['/usage-logs/task', '/profile'])

export type WorkspaceNav = {
  /** Top-level links shown in the brand bar. */
  primary: NavLink[]
  /** Administration entries, rendered as a menu. */
  admin: NavLink[]
  /** Every visible group, for the mobile menu. */
  groups: NavGroup[]
}

/**
 * Derive the workspace navigation from the module-filtered root navigation.
 * Keeps the backend `sidebar_modules` visibility rules and role gating in one
 * place while presenting the result as a horizontal brand bar.
 */
export function useWorkspaceNav(): WorkspaceNav {
  const { t } = useTranslation()
  const navGroups = useRootNavGroups()

  return useMemo(() => {
    const primary: NavLink[] = []
    const admin: NavLink[] = []

    for (const group of navGroups) {
      for (const item of group.items) {
        if (!('url' in item) || !item.url) continue
        const link = item as NavLink
        if (group.id === 'admin') {
          admin.push(link)
          continue
        }
        if (HIDDEN_PRIMARY_URLS.has(String(link.url))) continue
        primary.push(
          link.url === '/dashboard/models'
            ? { ...link, title: t('Usage') }
            : link
        )
      }
    }

    return { primary, admin, groups: navGroups }
  }, [navGroups, t])
}
