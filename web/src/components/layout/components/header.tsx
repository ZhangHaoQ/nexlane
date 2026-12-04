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

type HeaderProps = React.HTMLAttributes<HTMLElement>

/**
 * Brand bar frame shared by the console workspace and the public site.
 * `--app-header-height` keeps both surfaces on the same vertical rhythm.
 */
export function Header({ className, children, ...props }: HeaderProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-40 h-[var(--app-header-height,3.5rem)] w-full shrink-0',
        'bg-background/85 backdrop-blur-md',
        'border-b border-border/60',
        className
      )}
      {...props}
    >
      <div className='mx-auto flex h-full w-full max-w-(--workspace-max-width) items-center gap-3 px-4 sm:px-6'>
        {children}
      </div>
    </header>
  )
}
