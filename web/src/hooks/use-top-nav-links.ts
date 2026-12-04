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
import {
  BookOpen,
  Boxes,
  Calculator,
  Code,
  FileText,
  Info,
  KeyRound,
  LifeBuoy,
  MessageCircle,
  PieChart,
  ReceiptText,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { resolveDocsLink } from '@/lib/constants'
import { parseHeaderNavModulesFromStatus } from '@/lib/nav-modules'
import { PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION } from '@/lib/seo-routes'
import { SUPPORT_HREF } from '@/lib/support'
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

  // The brand mark already links home, so the bar leads with the catalog.
  if (modules.pricing.enabled) {
    links.push({
      title: translate('Models'),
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

  if (modules.console !== false) {
    links.push({
      title: translate('Playground'),
      href: '/playground',
      requiresAuth: !isAuthenticated,
      nofollow: true,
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

  if (modules.console !== false) {
    links.push({
      title: translate('Console'),
      href: '/dashboard',
      nofollow: true,
    })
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

export type TopNavMenuItem = {
  title: string
  description: string
  href: string
  icon: LucideIcon
  external?: boolean
}

export type TopNavMenu = {
  id: string
  title: string
  /** A plain link instead of a dropdown. */
  href?: string
  columns: { title?: string; items: TopNavMenuItem[] }[]
}

/**
 * Header menus for wide screens: studio, models, products, analytics and
 * resources, each a dropdown of described links. Modules switched off in the
 * header settings drop their entries, and empty menus are left out.
 */
export function buildTopNavMenus(
  options: BuildTopNavLinksOptions
): TopNavMenu[] {
  const { status, translate } = options
  const modules = parseHeaderNavModulesFromStatus(status)
  const docsLink = resolveDocsLink(
    typeof status?.docs_link === 'string' ? status.docs_link : undefined
  )
  const consoleEnabled = modules.console !== false
  const pricing = modules.pricing.enabled
  const item = (enabled: boolean, value: TopNavMenuItem): TopNavMenuItem[] =>
    enabled
      ? [
          {
            ...value,
            title: translate(value.title),
            description: translate(value.description),
          },
        ]
      : []

  const menus: TopNavMenu[] = [
    {
      id: 'studio',
      title: translate('Studio'),
      columns: [
        {
          items: [
            ...item(consoleEnabled, {
              title: 'Chat',
              description: 'Try any model in your browser.',
              href: '/playground',
              icon: MessageCircle,
            }),
            ...item(consoleEnabled, {
              title: 'API Keys',
              description: 'Create a key and call models from your code.',
              href: '/keys',
              icon: KeyRound,
            }),
          ],
        },
      ],
    },
    {
      id: 'models',
      title: translate('Models'),
      href: pricing ? '/pricing' : undefined,
      columns: [],
    },
    {
      id: 'products',
      title: translate('Products'),
      columns: [
        {
          title: translate('Products and pricing'),
          items: [
            ...item(pricing, {
              title: 'Models',
              description: 'Every model with its per-token price.',
              href: '/pricing',
              icon: Boxes,
            }),
            ...item(true, {
              title: 'LLM cost calculator',
              description: 'Estimate your monthly spend before you start.',
              href: '/llm-cost-calculator',
              icon: Calculator,
            }),
          ],
        },
        {
          title: translate('Plans and billing'),
          items: item(consoleEnabled, {
            title: 'Billing & top-up',
            description: 'Top up your balance or buy a plan.',
            href: '/wallet',
            icon: ReceiptText,
          }),
        },
      ],
    },
    {
      id: 'analytics',
      title: translate('Analytics'),
      columns: [
        {
          items: [
            ...item(modules.rankings.enabled, {
              title: 'Model rankings',
              description: 'See which models developers use most.',
              href: '/rankings',
              icon: TrendingUp,
            }),
            ...item(consoleEnabled, {
              title: 'Your usage',
              description: 'Track your tokens, spend and requests.',
              href: '/dashboard/models',
              icon: PieChart,
            }),
          ],
        },
      ],
    },
    {
      id: 'resources',
      title: translate('Resources'),
      columns: [
        {
          title: translate('Developers'),
          items: [
            ...item(modules.docs !== false, {
              title: 'Docs',
              description: 'Guides, parameters and API reference.',
              href: docsLink,
              icon: BookOpen,
              external: /^https?:\/\//i.test(docsLink),
            }),
            ...item(true, {
              title: 'OpenAI-compatible API',
              description: 'Change the base URL and keep your SDK.',
              href: '/openai-compatible-api',
              icon: Code,
            }),
          ],
        },
        {
          title: translate('Company and support'),
          items: [
            ...item(modules.about !== false, {
              title: 'About',
              description: 'Who we are and how Nexlane works.',
              href: '/about',
              icon: Info,
            }),
            ...item(true, {
              title: 'Contact support',
              description: 'Email us about billing or integration.',
              href: SUPPORT_HREF,
              icon: LifeBuoy,
              external: true,
            }),
            ...item(true, {
              title: 'Privacy Policy',
              description: 'How we handle your data.',
              href: '/privacy-policy',
              icon: ShieldCheck,
            }),
            ...item(true, {
              title: 'User Agreement',
              description: 'The terms for using the service.',
              href: '/user-agreement',
              icon: FileText,
            }),
          ],
        },
      ],
    },
  ]

  return menus.flatMap((menu) => {
    if (menu.href) return [menu]
    const columns = menu.columns.filter((column) => column.items.length > 0)
    return columns.length > 0 ? [{ ...menu, columns }] : []
  })
}

export function useTopNavMenus(translationLanguage?: string): TopNavMenu[] {
  const { i18n, t } = useTranslation()
  const translate = translationLanguage
    ? i18n.getFixedT(translationLanguage)
    : t
  const { status } = useStatus()
  const isAuthenticated = useAuthStore((state) => !!state.auth.user)

  return buildTopNavMenus({
    status: status as Record<string, unknown> | null,
    isAuthenticated,
    translate,
  })
}
