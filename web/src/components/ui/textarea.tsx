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
import * as React from 'react'

import { cn } from '@/lib/utils'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot='textarea'
      className={cn(
        'bg-muted/70 hover:border-border placeholder:text-muted-foreground/70 flex field-sizing-content max-h-96 min-h-16 w-full overflow-y-auto rounded-lg border border-transparent px-3 py-2 text-base transition-colors outline-none md:text-[13px]',
        'focus-visible:bg-background focus-visible:border-primary/60 focus-visible:ring-primary/15 focus-visible:ring-2',
        'disabled:bg-muted/50 disabled:text-muted-foreground disabled:cursor-not-allowed',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-invalid:ring-2',
        'dark:bg-muted/60 dark:focus-visible:bg-transparent dark:disabled:bg-muted/30 dark:aria-invalid:border-destructive/60',
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
