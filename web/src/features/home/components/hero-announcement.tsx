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
import { ArrowRight } from 'lucide-react'

import type { AnnouncementItem } from '@/features/dashboard/types'
import { useStatus } from '@/hooks/use-status'

import { useHomeTranslation } from '../use-home-translation'

const PILL_CLASS =
  'group bg-card/80 hover:border-primary/40 inline-flex max-w-full items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-xs shadow-sm backdrop-blur-sm transition-colors'

/**
 * Hero promo slot: the newest real console announcement when one is
 * published, otherwise the static eyebrow. Never shows invented promotions.
 */
export function HeroAnnouncement(props: { eyebrow: string }) {
  const { t } = useHomeTranslation()
  const { status } = useStatus()
  const announcements = status?.announcements_enabled
    ? (status.announcements as AnnouncementItem[] | undefined)
    : undefined
  // The backend returns announcements sorted newest first.
  const text = (announcements?.[0]?.content ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) {
    return (
      <p className='text-primary text-xs font-semibold tracking-[0.14em] uppercase'>
        {props.eyebrow}
      </p>
    )
  }

  return (
    <Link
      to='/dashboard/$section'
      params={{ section: 'overview' }}
      rel='nofollow'
      className={PILL_CLASS}
    >
      <span className='bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-[11px] font-semibold'>
        {t('New')}
      </span>
      <span className='text-foreground/80 min-w-0 truncate'>{text}</span>
      <ArrowRight className='text-muted-foreground size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5' />
    </Link>
  )
}
