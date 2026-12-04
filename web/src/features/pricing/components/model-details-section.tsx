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
import { cn } from '@/lib/utils'

/** Bordered panel used by every section of the model detail page. */
export function ModelDetailsSection(props: {
  id: string
  title: string
  description?: string
  actions?: React.ReactNode
  className?: string
  bodyClassName?: string
  children: React.ReactNode
}) {
  const headingId = `${props.id}-title`

  return (
    <section
      id={props.id}
      aria-labelledby={headingId}
      className={cn(
        'bg-card scroll-mt-24 overflow-hidden rounded-xl border',
        props.className
      )}
    >
      <div className='flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b px-4 py-3 sm:px-5'>
        <div className='min-w-0'>
          <h2
            id={headingId}
            className='text-foreground text-[15px] font-semibold tracking-tight'
          >
            {props.title}
          </h2>
          {props.description && (
            <p className='text-muted-foreground mt-0.5 text-xs leading-relaxed'>
              {props.description}
            </p>
          )}
        </div>
        {props.actions}
      </div>
      <div className={cn('p-4 sm:p-5', props.bodyClassName)}>
        {props.children}
      </div>
    </section>
  )
}

/** Small uppercase label that introduces a block inside a section panel. */
export function ModelDetailsSubheading(props: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <h3
      className={cn(
        'text-muted-foreground mb-2.5 text-[11px] font-semibold tracking-wider uppercase',
        props.className
      )}
    >
      {props.children}
    </h3>
  )
}
