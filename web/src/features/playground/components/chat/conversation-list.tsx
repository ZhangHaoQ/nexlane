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
import { Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'
import { getModelDisplayName } from '@/lib/model-display-name'

import type { PlaygroundConversation } from '../../lib'

type ConversationListProps = {
  conversations: PlaygroundConversation[]
  activeId: string
  disabled?: boolean
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  className?: string
}

function isToday(timestamp: number): boolean {
  return new Date(timestamp).toDateString() === new Date().toDateString()
}

/** Saved playground conversations, newest first, grouped by day. */
export function ConversationList(props: ConversationListProps) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const visible = needle
    ? props.conversations.filter((item) =>
        item.title.toLowerCase().includes(needle)
      )
    : props.conversations
  const groups = [
    { title: t('Today'), items: visible.filter((c) => isToday(c.updatedAt)) },
    {
      title: t('Earlier'),
      items: visible.filter((c) => !isToday(c.updatedAt)),
    },
  ].filter((group) => group.items.length > 0)

  return (
    <aside
      aria-label={t('Conversations')}
      className={cn(
        'flex w-64 shrink-0 flex-col gap-2.5 border-r border-border/60 p-3',
        props.className
      )}
    >
      <button
        type='button'
        onClick={props.onNew}
        disabled={props.disabled}
        className='bg-card hover:bg-muted focus-visible:ring-ring/40 flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] transition-colors outline-none focus-visible:ring-2 disabled:opacity-50'
      >
        <Plus aria-hidden='true' className='size-4' />
        {t('New chat')}
      </button>

      <label className='bg-muted/70 text-muted-foreground hover:border-border focus-within:bg-background focus-within:border-primary/60 focus-within:ring-primary/15 dark:bg-muted/60 flex h-9 items-center gap-2 rounded-lg border border-transparent px-2.5 transition-colors focus-within:ring-2'>
        <Search aria-hidden='true' className='size-3.5 shrink-0' />
        <span className='sr-only'>{t('Search conversations')}</span>
        <input
          type='search'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('Search conversations')}
          className='text-foreground placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-[13px] outline-none'
        />
      </label>

      <div className='hover-scrollbar -mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1'>
        {groups.length === 0 ? (
          <p className='text-muted-foreground px-2.5 py-3 text-xs leading-5'>
            {needle
              ? t('No conversations match your search.')
              : t('Your conversations will appear here.')}
          </p>
        ) : null}
        {groups.map((group) => (
          <div key={group.title} className='flex flex-col gap-0.5'>
            <p className='text-muted-foreground px-2.5 pt-1 pb-1 text-[11px] font-medium'>
              {group.title}
            </p>
            {group.items.map((item) => {
              const active = item.id === props.activeId
              return (
                <div
                  key={item.id}
                  className={cn(
                    'group/conversation relative flex items-center rounded-lg transition-colors',
                    active
                      ? 'bg-muted/80 text-foreground'
                      : 'hover:bg-foreground/[0.04]'
                  )}
                >
                  <button
                    type='button'
                    onClick={() => props.onSelect(item.id)}
                    disabled={props.disabled}
                    aria-current={active ? 'true' : undefined}
                    className='focus-visible:ring-ring/40 flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 pr-9 text-left outline-none focus-visible:ring-2 disabled:cursor-not-allowed'
                  >
                    <span className='w-full truncate text-[13px]'>
                      {item.title}
                    </span>
                    {item.model ? (
                      <span className='text-muted-foreground w-full truncate text-[11px]'>
                        {getModelDisplayName(item.model)}
                      </span>
                    ) : null}
                  </button>
                  <button
                    type='button'
                    onClick={() => props.onDelete(item.id)}
                    disabled={props.disabled}
                    aria-label={t('Delete conversation {{title}}', {
                      title: item.title,
                    })}
                    className='text-muted-foreground hover:text-destructive focus-visible:ring-ring/40 absolute right-1 flex size-7 items-center justify-center rounded-md opacity-0 transition-opacity outline-none group-hover/conversation:opacity-100 focus-visible:opacity-100 focus-visible:ring-2'
                  >
                    <Trash2 aria-hidden='true' className='size-3.5' />
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </aside>
  )
}
