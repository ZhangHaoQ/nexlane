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
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { useSystemConfig } from '@/hooks/use-system-config'
import { cn } from '@/lib/utils'

type SystemBrandProps = {
  defaultName?: string
  defaultVersion?: string
  /**
   * Visual layout:
   * - 'sidebar': stacked card style (used inside the sidebar header).
   * - 'inline': compact horizontal pill (used inside the top app bar).
   */
  variant?: 'sidebar' | 'inline'
  className?: string
}

/**
 * System brand component
 * Displays current system logo + name.
 * - inline: compact pill in the top app bar; clicking navigates to home (/)
 * - sidebar: stacked card in the sidebar header (display only)
 */
export function SystemBrand(props: SystemBrandProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const { logo, systemName } = useSystemConfig()

  const variant = props.variant ?? 'sidebar'
  const name = status?.system_name || props.defaultName || systemName
  const version =
    status?.version || props.defaultVersion || t('Unknown version')

  if (variant === 'inline') {
    return (
      <Link
        to='/'
        aria-label={t('Go to home')}
        className={cn(
          'text-foreground inline-flex h-9 items-center gap-2 rounded-lg px-1.5 text-[15px] font-bold tracking-tight transition-colors outline-none select-none',
          'hover:bg-accent focus-visible:ring-ring/40 focus-visible:ring-2',
          props.className
        )}
      >
        <div className='bg-primary/10 ring-primary/15 flex size-7 items-center justify-center overflow-hidden rounded-lg ring-1'>
          <img
            src={logo}
            alt={t('Logo')}
            className='size-full rounded-lg object-cover'
          />
        </div>
        <span className='max-w-[12rem] truncate'>{name}</span>
      </Link>
    )
  }

  return (
    <Link
      to='/'
      aria-label={t('Go to home')}
      className={cn(
        'flex items-center gap-2.5 rounded-xl p-1 outline-none',
        'hover:bg-accent focus-visible:ring-ring/40 focus-visible:ring-2',
        props.className
      )}
    >
      <div className='bg-primary/10 ring-primary/15 flex aspect-square size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1'>
        <img
          src={logo}
          alt={t('Logo')}
          className='size-full rounded-xl object-cover'
        />
      </div>
      <div className='grid min-w-0 flex-1 text-start leading-tight'>
        <span className='text-foreground truncate text-[15px] font-bold tracking-tight'>
          {name}
        </span>
        <span className='text-muted-foreground truncate text-[11px] font-medium'>
          {version}
        </span>
      </div>
    </Link>
  )
}
