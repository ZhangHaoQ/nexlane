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
// Sliding-thumb segmented control, after the magnetic select on bencho.dev
// (MIT, © 2026 Lorenzo Cabra).
import { motion } from 'motion/react'
import { useId, type KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'

export type ApiKeySegmentedOption<T extends string> = {
  value: T
  label: string
}

type ApiKeySegmentedChoiceProps<T extends string> = {
  value: T
  options: ApiKeySegmentedOption<T>[]
  onChange: (value: T) => void
  label: string
  className?: string
}

export function ApiKeySegmentedChoice<T extends string>(
  props: ApiKeySegmentedChoiceProps<T>
) {
  const thumbId = useId()

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
      event.key
    ]
    if (!step) return
    event.preventDefault()
    const count = props.options.length
    const current = props.options.findIndex((o) => o.value === props.value)
    const next = (current + step + count) % count
    props.onChange(props.options[next].value)
    event.currentTarget
      .querySelectorAll<HTMLButtonElement>('[role="radio"]')
      [next]?.focus()
  }

  return (
    <div
      role='radiogroup'
      aria-label={props.label}
      onKeyDown={handleKeyDown}
      className={cn(
        'bg-muted/70 grid auto-cols-fr grid-flow-col gap-0.5 rounded-lg p-0.5',
        props.className
      )}
    >
      {props.options.map((option) => {
        const selected = option.value === props.value
        return (
          <button
            key={option.value}
            type='button'
            role='radio'
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => props.onChange(option.value)}
            className={cn(
              'focus-visible:ring-ring/50 relative h-8 min-w-0 rounded-md px-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2',
              selected
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {selected && (
              <motion.span
                layoutId={thumbId}
                aria-hidden='true'
                className='bg-background ring-border/70 absolute inset-0 rounded-md shadow-sm ring-1'
                transition={{ type: 'spring', stiffness: 520, damping: 40 }}
              />
            )}
            <span className='relative'>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
