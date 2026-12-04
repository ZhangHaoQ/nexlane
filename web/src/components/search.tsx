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
import { SearchIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useSearch } from '@/context/search-provider'
import { cn } from '@/lib/utils'

import { Button } from './ui/button'

type SearchProps = {
  className?: string
  type?: React.HTMLInputTypeAttribute
  placeholder?: string
  compact?: boolean
}

export function Search({
  className = '',
  placeholder,
  compact = false,
}: SearchProps) {
  const { t } = useTranslation()
  const { setOpen } = useSearch()
  const resolvedPlaceholder = placeholder ?? t('Search')
  return (
    <Button
      variant='outline'
      className={cn(
        'bg-muted/70 hover:border-border group text-muted-foreground hover:bg-muted/70 hover:text-foreground relative h-9 gap-2 rounded-full border-transparent text-[13px] font-normal shadow-none dark:bg-muted/60',
        compact
          ? 'w-9 shrink-0 justify-center p-0 2xl:w-44 2xl:justify-start 2xl:ps-3 2xl:pe-12'
          : 'w-full flex-1 justify-start ps-3 sm:w-40 sm:pe-14 md:flex-none lg:w-52 xl:w-64',
        className
      )}
      onClick={() => setOpen(true)}
      aria-label={resolvedPlaceholder}
    >
      <SearchIcon aria-hidden='true' className='shrink-0' size={16} />
      <span className={cn('truncate', compact && 'hidden 2xl:inline')}>
        {resolvedPlaceholder}
      </span>
      <kbd
        className={cn(
          'bg-background text-muted-foreground pointer-events-none absolute end-1.5 top-1/2 hidden h-6 -translate-y-1/2 items-center gap-0.5 rounded-full border px-2 font-mono text-[10px] font-medium select-none',
          compact ? '2xl:flex' : 'sm:flex'
        )}
      >
        <span className='text-xs'>⌘</span>
        {t('K')}
      </kbd>
    </Button>
  )
}
