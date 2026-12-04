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
import {
  Banknote,
  BookOpen,
  ChevronUp,
  FileText,
  Gauge,
  KeyRound,
  MessageCircle,
  PieChart,
  ReceiptText,
  SlidersHorizontal,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useRootNavGroups } from '@/hooks/use-sidebar-view'
import { useStatus } from '@/hooks/use-status'
import { resolveDocsLink } from '@/lib/constants'
import { cn } from '@/lib/utils'

import { checkIsActive } from '../lib/url-utils'
import type { NavItem } from '../types'

// Reachable from page tabs instead of the sidebar.
const HIDDEN_URLS = new Set(['/usage-logs/task'])

type SidebarEntry = {
  url: string
  titleKey: string
  icon: LucideIcon
  /**
   * Shown when this nav item is visible; dashboard sections that are not
   * nav items of their own ride on the analytics item's visibility.
   */
  visibleWith?: string
}

/**
 * Console sections in reading order. Visibility comes from the
 * module-filtered nav groups, so hidden modules and role gating still apply;
 * anything not placed here falls into the account section, and admin pages
 * keep their own group.
 */
const SECTIONS: { id: string; titleKey: string; entries: SidebarEntry[] }[] = [
  {
    id: 'account',
    titleKey: 'Account',
    entries: [
      { url: '/dashboard/overview', titleKey: 'Overview', icon: Gauge },
      { url: '/wallet', titleKey: 'Billing & top-up', icon: ReceiptText },
      { url: '/keys', titleKey: 'API Keys', icon: KeyRound },
      { url: '/profile', titleKey: 'Settings', icon: SlidersHorizontal },
    ],
  },
  {
    id: 'studio',
    titleKey: 'Studio',
    entries: [{ url: '/playground', titleKey: 'Chat', icon: MessageCircle }],
  },
  {
    id: 'models',
    titleKey: 'Models',
    entries: [
      { url: '/dashboard/models', titleKey: 'Usage', icon: PieChart },
      { url: '/usage-logs/common', titleKey: 'Logs', icon: FileText },
      {
        url: '/dashboard/flow',
        titleKey: 'Cost',
        icon: Banknote,
        visibleWith: '/dashboard/models',
      },
    ],
  },
]

type ConsoleSidebarProps = {
  /** Icon-only rail, used by full-height tools such as the playground. */
  collapsed?: boolean
  className?: string
}

type SidebarLink = {
  url: string
  title: string
  icon?: React.ElementType
  item: NavItem
}

function getItemUrl(item: NavItem): string | null {
  if ('url' in item && item.url) return String(item.url)
  if ('items' in item && item.items?.[0]?.url) return String(item.items[0].url)
  return null
}

/**
 * Console navigation under the shared header: account, studio and model
 * groups that fold away, on the page background.
 */
export function ConsoleSidebar(props: ConsoleSidebarProps) {
  const { t } = useTranslation()
  const groups = useRootNavGroups()
  const href = useLocation({ select: (location) => location.href })
  const { status } = useStatus()
  const docsUrl = resolveDocsLink(status?.docs_link as string | undefined)
  const [folded, setFolded] = useState<Set<string>>(() => new Set())

  const byUrl = new Map<string, NavItem>()
  const adminLinks: SidebarLink[] = []
  for (const group of groups) {
    for (const item of group.items) {
      const url = getItemUrl(item)
      if (url == null || HIDDEN_URLS.has(url)) continue
      if (group.id === 'admin') {
        adminLinks.push({ url, title: item.title, icon: item.icon, item })
      } else {
        byUrl.set(url, item)
      }
    }
  }
  if (adminLinks.length > 0 && byUrl.has('/dashboard/models')) {
    adminLinks.unshift({
      url: '/dashboard/users',
      title: t('User Analytics'),
      icon: UsersRound,
      item: { title: t('User Analytics'), url: '/dashboard/users' },
    })
  }

  const placed = new Set(
    SECTIONS.flatMap((section) => section.entries.map((entry) => entry.url))
  )
  const sections = [
    ...SECTIONS.map((section) => {
      const links: SidebarLink[] = section.entries.flatMap((entry) => {
        if (!byUrl.has(entry.visibleWith ?? entry.url)) return []
        const title = t(entry.titleKey)
        return [
          {
            url: entry.url,
            title,
            icon: entry.icon,
            item: { title, url: entry.url },
          },
        ]
      })
      if (section.id === 'account') {
        for (const [url, item] of byUrl) {
          if (placed.has(url)) continue
          links.push({ url, title: item.title, icon: item.icon, item })
        }
      }
      return { id: section.id, title: t(section.titleKey), links }
    }),
    { id: 'admin', title: t('Admin'), links: adminLinks },
  ]
  const toggle = (id: string) =>
    setFolded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <nav
      aria-label={t('Console')}
      className={cn(
        'hover-scrollbar flex shrink-0 flex-col gap-4 overflow-y-auto py-3',
        props.collapsed ? 'w-16 items-center px-2' : 'w-56 px-3',
        props.className
      )}
    >
      {sections.map((section) => {
        if (section.links.length === 0) return null
        const isFolded = !props.collapsed && folded.has(section.id)
        const listId = `console-nav-${section.id}`
        return (
          <div
            key={section.id}
            className={cn('flex flex-col gap-0.5', props.collapsed && 'w-full')}
          >
            {props.collapsed ? null : (
              <button
                type='button'
                aria-expanded={!isFolded}
                aria-controls={listId}
                onClick={() => toggle(section.id)}
                className='text-muted-foreground hover:text-foreground focus-visible:ring-ring/40 flex h-8 items-center justify-between rounded-md px-3 text-[13px] outline-none focus-visible:ring-2'
              >
                {section.title}
                <ChevronUp
                  aria-hidden='true'
                  className={cn(
                    'text-muted-foreground size-3.5 transition-transform',
                    isFolded && 'rotate-180'
                  )}
                />
              </button>
            )}
            <div
              id={listId}
              hidden={isFolded}
              className='flex flex-col gap-0.5'
            >
              {section.links.map((link) => {
                const active = checkIsActive(href, link.item)
                return (
                  <Link
                    key={link.url}
                    to={link.url}
                    title={props.collapsed ? link.title : undefined}
                    aria-label={props.collapsed ? link.title : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'focus-visible:ring-ring/40 flex h-9 items-center gap-2.5 rounded-[10px] text-sm transition-[background-color,color,box-shadow] outline-none focus-visible:ring-2',
                      props.collapsed ? 'justify-center' : 'px-3',
                      active
                        ? 'bg-card text-foreground font-semibold shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.06)]'
                        : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground'
                    )}
                  >
                    {link.icon ? (
                      <link.icon
                        aria-hidden='true'
                        className='size-4 shrink-0'
                      />
                    ) : null}
                    {props.collapsed ? null : (
                      <span className='truncate'>{link.title}</span>
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        )
      })}

      {props.collapsed ? null : (
        <div className='bg-card mt-auto flex flex-col gap-1.5 rounded-xl border p-3.5'>
          <span className='text-[13px] font-semibold'>
            {t('Integration guide')}
          </span>
          <span className='text-muted-foreground text-xs leading-5'>
            {t('Connect your existing SDK to Nexlane in a few minutes.')}
          </span>
          <a
            href={docsUrl}
            target={docsUrl.startsWith('http') ? '_blank' : undefined}
            rel='noopener noreferrer'
            className='text-primary inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold'
          >
            <BookOpen aria-hidden='true' className='size-3.5' />
            {t('Read the docs')}
          </a>
        </div>
      )}
    </nav>
  )
}
