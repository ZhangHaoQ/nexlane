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
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { resolveDocsLink } from '@/lib/constants'
import { parseHeaderNavModulesFromStatus } from '@/lib/nav-modules'
import { PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION } from '@/lib/seo-routes'
import { useAuthStore } from '@/stores/auth-store'

export type TopNavLink = {
  title: string
  href: string
  disabled?: boolean
  requiresAuth?: boolean
  nofollow?: boolean
  external?: boolean
}

type BuildTopNavLinksOptions = {
  status: Record<string, unknown> | null
  isAuthenticated: boolean
  translate: (key: string) => string
}

export function buildTopNavLinks(
  options: BuildTopNavLinksOptions
): TopNavLink[] {
  const { status, isAuthenticated, translate } = options
  const modules = parseHeaderNavModulesFromStatus(status)
  const docsLink = resolveDocsLink(
    typeof status?.docs_link === 'string' ? status.docs_link : undefined
  )
  const links: TopNavLink[] = []

  if (modules.home !== false) {
    links.push({ title: translate('Home'), href: '/' })
  }

  if (modules.console !== false) {
    links.push({
      title: translate('Console'),
      href: '/dashboard',
      nofollow: true,
    })
  }

  if (modules.pricing.enabled) {
    links.push({
      title: translate('Model Square'),
      href: '/pricing',
      requiresAuth: modules.pricing.requireAuth && !isAuthenticated,
      nofollow: modules.pricing.requireAuth,
    })
  }

  if (PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION && modules.rankings.enabled) {
    links.push({
      title: translate('Rankings'),
      href: '/rankings',
      requiresAuth: modules.rankings.requireAuth && !isAuthenticated,
      nofollow: modules.rankings.requireAuth,
    })
  }

  if (modules.docs !== false) {
    links.push(
      docsLink !== '/docs'
        ? {
            title: translate('Docs'),
            href: docsLink,
            external: /^https?:\/\//i.test(docsLink),
          }
        : { title: translate('Docs'), href: '/docs' }
    )
  }

  if (modules.about !== false) {
    links.push({ title: translate('About'), href: '/about' })
  }

  return links
}

/**
 * Generate top navigation links based on HeaderNavModules configuration from backend /api/status
 * Backend format example (stringified JSON):
 * {
 *   home: true,
 *   console: true,
 *   pricing: { enabled: true, requireAuth: false },
 *   rankings: { enabled: true, requireAuth: false },
 *   docs: true,
 *   about: true
 * }
 */
export function useTopNavLinks(translationLanguage?: string): TopNavLink[] {
  const { i18n, t } = useTranslation()
  const translate = translationLanguage
    ? i18n.getFixedT(translationLanguage)
    : t
  const { status } = useStatus()
  const { auth } = useAuthStore()

  const isAuthed = !!auth?.user

  return buildTopNavLinks({
    status: status as Record<string, unknown> | null,
    isAuthenticated: isAuthed,
    translate,
  })
}
