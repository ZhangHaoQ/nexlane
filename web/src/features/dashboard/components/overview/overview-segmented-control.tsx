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

type SegmentedControlProps<T extends string> = {
  label: string
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
}

/** Compact pill switcher for chart metrics and time ranges. */
export function SegmentedControl<T extends string>(
  props: SegmentedControlProps<T>
) {
  return (
    <div
      role='radiogroup'
      aria-label={props.label}
      className='bg-muted/60 inline-flex shrink-0 items-center gap-0.5 rounded-lg border p-0.5'
    >
      {props.options.map((option) => {
        const selected = option.value === props.value
        return (
          <button
            key={option.value}
            type='button'
            role='radio'
            aria-checked={selected}
            onClick={() => props.onChange(option.value)}
            className={cn(
              'focus-visible:ring-ring/40 h-7 rounded-md px-2.5 text-xs transition-colors outline-none focus-visible:ring-2',
              selected
                ? 'bg-card text-foreground font-medium shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
