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
import { ChevronRight, Megaphone } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/components/dialog'
import { RichContent } from '@/components/rich-content'
import { ScrollArea } from '@/components/ui/scroll-area'
import { getPreviewText } from '@/features/dashboard/lib'
import type { AnnouncementItem } from '@/features/dashboard/types'
import { getAnnouncementColorClass } from '@/lib/colors'
import { formatDateTimeObject } from '@/lib/time'
import { cn } from '@/lib/utils'

/**
 * The newest announcement as a single line above the overview; the full list
 * opens in a dialog.
 */
export function OverviewAnnouncementBar(props: { items: AnnouncementItem[] }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const latest = props.items[0]
  if (!latest) return null

  return (
    <>
      <button
        type='button'
        onClick={() => setOpen(true)}
        className='group hover:bg-muted/40 focus-visible:ring-ring/40 flex w-full min-w-0 items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors outline-none focus-visible:ring-2'
      >
        <Megaphone
          aria-hidden='true'
          className='text-muted-foreground size-4 shrink-0'
        />
        <span
          className={cn(
            'size-1.5 shrink-0 rounded-full',
            getAnnouncementColorClass(latest.type)
          )}
        />
        <span className='min-w-0 flex-1 truncate text-sm'>
          {getPreviewText(latest.content, 160)}
        </span>
        {latest.publishDate ? (
          <time className='text-muted-foreground hidden shrink-0 text-xs sm:inline'>
            {new Date(latest.publishDate).toLocaleDateString()}
          </time>
        ) : null}
        <span className='text-muted-foreground group-hover:text-foreground flex shrink-0 items-center text-xs font-medium'>
          {props.items.length > 1
            ? t('All {{count}}', { count: props.items.length })
            : t('Details')}
          <ChevronRight aria-hidden='true' className='size-3.5' />
        </span>
      </button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={t('Announcements')}
        contentClassName='sm:max-w-lg'
        contentHeight='auto'
      >
        <ScrollArea className='max-h-[min(64vh,560px)] pr-4'>
          <ol className='flex flex-col'>
            {props.items.map((item, idx) => (
              <li
                key={item.id ?? `announcement-${idx}`}
                className='flex gap-3 border-b py-4 first:pt-0 last:border-b-0'
              >
                <span
                  className={cn(
                    'mt-2 size-1.5 shrink-0 rounded-full',
                    getAnnouncementColorClass(item.type)
                  )}
                />
                <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                  {item.publishDate ? (
                    <time className='text-muted-foreground text-xs'>
                      {formatDateTimeObject(new Date(item.publishDate))}
                    </time>
                  ) : null}
                  <RichContent breaks content={item.content} />
                  {item.extra ? (
                    <RichContent
                      breaks
                      content={item.extra}
                      className='text-muted-foreground text-sm'
                    />
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </ScrollArea>
      </Dialog>
    </>
  )
}
