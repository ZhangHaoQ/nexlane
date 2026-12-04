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
import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  FlaskConical,
  KeyRound,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { resolveDocsLink } from '@/lib/constants'

type Resource = {
  key: string
  title: string
  description: string
  icon: LucideIcon
  to?: string
  href?: string
}

const CARD_CLASS =
  'bg-card hover:bg-muted/40 focus-visible:ring-ring/40 group flex min-h-20 items-center gap-3 rounded-xl border px-5 py-4 transition-colors outline-none focus-visible:ring-2'

/** Shortcuts to the places people go next. */
export function OverviewResources() {
  const { t } = useTranslation()
  const { status } = useStatus()
  const docsUrl = resolveDocsLink(status?.docs_link as string | undefined)
  const resources: Resource[] = [
    {
      key: 'keys',
      title: t('API keys'),
      description: t('Create and manage access'),
      icon: KeyRound,
      to: '/keys',
    },
    {
      key: 'playground',
      title: t('Playground'),
      description: t('Try any model in the browser'),
      icon: FlaskConical,
      to: '/playground',
    },
    {
      key: 'models',
      title: t('Models'),
      description: t('Prices and capabilities'),
      icon: Boxes,
      to: '/pricing',
    },
    {
      key: 'docs',
      title: t('Docs'),
      description: t('Protocols, parameters and API reference'),
      icon: BookOpen,
      href: docsUrl,
    },
  ]

  return (
    <div className='grid gap-3 sm:grid-cols-2'>
      {resources.map((resource) => {
        const body = (
          <>
            <span className='bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg'>
              <resource.icon aria-hidden='true' className='size-4' />
            </span>
            <span className='flex min-w-0 flex-1 flex-col'>
              <span className='text-sm font-semibold'>{resource.title}</span>
              <span className='text-muted-foreground truncate text-xs'>
                {resource.description}
              </span>
            </span>
            <ArrowUpRight
              aria-hidden='true'
              className='text-muted-foreground group-hover:text-foreground size-4 shrink-0 transition-colors'
            />
          </>
        )
        if (resource.to) {
          return (
            <Link key={resource.key} to={resource.to} className={CARD_CLASS}>
              {body}
            </Link>
          )
        }
        const external = resource.href?.startsWith('http') ?? false
        return (
          <a
            key={resource.key}
            href={resource.href}
            target={external ? '_blank' : undefined}
            rel='noopener noreferrer'
            className={CARD_CLASS}
          >
            {body}
          </a>
        )
      })}
    </div>
  )
}
