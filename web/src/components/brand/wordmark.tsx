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
import { LogoTile } from '@/assets/logo'
import { cn } from '@/lib/utils'

type WordmarkProps = {
  name?: string
  className?: string
  tileClassName?: string
}

/** Brand lockup: tile mark plus the name in a tight bold grotesque. */
export function Wordmark(props: WordmarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', props.className)}>
      <LogoTile className={cn('size-8 shrink-0', props.tileClassName)} />
      <span className='text-foreground text-[17px] font-bold tracking-[-0.02em]'>
        {props.name ?? 'Nexlane'}
      </span>
    </span>
  )
}
