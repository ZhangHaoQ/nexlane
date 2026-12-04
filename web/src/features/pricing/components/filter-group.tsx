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
import { Check, ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'

export type FilterOption = {
  value: string
  label: string
  count?: number
  suffix?: string
  icon?: ReactNode
}

export interface FilterGroupProps {
  title: string
  value: string
  options: FilterOption[]
  onChange: (value: string) => void
  /** Show options as compact chips instead of a checklist. */
  layout?: 'list' | 'chips'
  /** Number of options visible before "Show more". */
  visibleCount?: number
  defaultOpen?: boolean
}

/**
 * One collapsible sidebar filter group. Every group is single-select because
 * the catalog search params carry one value per dimension; the first option is
 * the "all" reset for that group.
 */
export function FilterGroup(props: FilterGroupProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const visibleCount = props.visibleCount ?? props.options.length
  const hasMore = props.options.length > visibleCount
  const activeIndex = props.options.findIndex(
    (option) => option.value === props.value
  )
  const shownOptions =
    expanded || !hasMore
      ? props.options
      : props.options.filter(
          (_, index) => index < visibleCount || index === activeIndex
        )
  const isFiltered = activeIndex > 0

  return (
    <Collapsible defaultOpen={props.defaultOpen ?? true} className='py-2'>
      <CollapsibleTrigger className='group focus-visible:ring-ring/40 flex min-h-11 w-full items-center justify-between gap-2 rounded-md text-left outline-none focus-visible:ring-2 sm:min-h-10'>
        <span className='text-foreground flex items-center gap-2 text-sm font-semibold'>
          {props.title}
          {isFiltered && (
            <span
              aria-hidden='true'
              className='bg-primary size-1.5 rounded-full'
            />
          )}
        </span>
        <ChevronDown
          aria-hidden='true'
          className='text-muted-foreground size-4 transition-transform group-data-[panel-open]:rotate-180'
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div
          role='group'
          aria-label={props.title}
          className={cn(
            'pb-3',
            props.layout === 'chips' ? 'flex flex-wrap gap-1.5' : 'space-y-0.5'
          )}
        >
          {shownOptions.map((option) => {
            const active = option.value === props.value
            const trailing = option.suffix ?? option.count

            if (props.layout === 'chips') {
              return (
                <button
                  key={option.value}
                  type='button'
                  aria-pressed={active}
                  onClick={() => props.onChange(option.value)}
                  className={cn(
                    'focus-visible:ring-ring/40 inline-flex min-h-11 items-center gap-1.5 rounded-md border px-2.5 font-mono text-xs transition-colors outline-none focus-visible:ring-2 sm:min-h-7',
                    active
                      ? 'border-primary/50 bg-primary/10 text-primary'
                      : 'border-border/70 text-muted-foreground hover:border-primary/30 hover:text-foreground'
                  )}
                >
                  {option.label}
                </button>
              )
            }

            return (
              <button
                key={option.value}
                type='button'
                aria-pressed={active}
                onClick={() => props.onChange(option.value)}
                title={option.label}
                className={cn(
                  'focus-visible:ring-ring/40 flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition-colors outline-none focus-visible:ring-2 sm:min-h-8',
                  active
                    ? 'text-foreground bg-card font-medium shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.05)]'
                    : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground'
                )}
              >
                {option.icon && (
                  <span
                    aria-hidden='true'
                    className='flex size-4 shrink-0 items-center justify-center'
                  >
                    {option.icon}
                  </span>
                )}
                <span className='min-w-0 flex-1 truncate'>{option.label}</span>
                {active && props.options.indexOf(option) > 0 ? (
                  <Check
                    aria-hidden='true'
                    className='text-primary size-3.5 shrink-0'
                  />
                ) : null}
                {trailing != null && (
                  <span className='text-muted-foreground/80 shrink-0 text-[11px] tabular-nums'>
                    {trailing}
                  </span>
                )}
              </button>
            )
          })}
          {hasMore && (
            <button
              type='button'
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              className='text-foreground/80 hover:text-foreground focus-visible:ring-ring/40 min-h-11 rounded-md px-2 text-left text-[13px] font-medium outline-none focus-visible:ring-2 sm:min-h-8'
            >
              {expanded
                ? t('Show less')
                : t('Show {{count}} more', {
                    count: props.options.length - shownOptions.length,
                  })}
            </button>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
