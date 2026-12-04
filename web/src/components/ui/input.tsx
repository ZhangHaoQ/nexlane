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
import { Input as InputPrimitive } from '@base-ui/react/input'
import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <InputPrimitive
      type={type}
      data-slot='input'
      className={cn(
        'bg-muted/70 border-transparent hover:border-border file:text-foreground placeholder:text-muted-foreground/70',
        'focus-visible:bg-background focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary/15',
        'disabled:bg-muted/50 disabled:text-muted-foreground',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
        'dark:bg-muted/60 dark:focus-visible:bg-transparent dark:disabled:bg-muted/30',
        'dark:aria-invalid:border-destructive/60 dark:aria-invalid:ring-destructive/30',
        'h-8 w-full min-w-0 rounded-lg border px-3 py-1 text-[13px]',
        'transition-all duration-75 outline-none',
        'file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-[13px] file:font-medium',
        'disabled:pointer-events-none disabled:cursor-not-allowed',
        'aria-invalid:ring-1 aria-invalid:ring-inset',
        'md:text-[13px]',
        className
      )}
      {...props}
    />
  )
}

export { Input }
