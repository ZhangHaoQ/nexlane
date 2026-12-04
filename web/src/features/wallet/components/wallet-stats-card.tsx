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
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'

import type { UserWalletData } from '../types'

interface WalletStatsCardProps {
  user: UserWalletData | null
  loading?: boolean
}

const CARD_CLASS =
  'bg-muted/60 relative flex min-h-32 flex-col justify-between gap-5 rounded-2xl p-5 sm:p-6'

/** Balance, lifetime usage and request count as three headline cards. */
export function WalletStatsCard(props: WalletStatsCardProps) {
  const { t } = useTranslation()
  const stats = [
    {
      key: 'balance',
      label: t('Current Balance'),
      value: formatQuota(props.user?.quota ?? 0),
    },
    {
      key: 'usage',
      label: t('Total Usage'),
      value: formatQuota(props.user?.used_quota ?? 0),
    },
    {
      key: 'requests',
      label: t('API Requests'),
      value: (props.user?.request_count ?? 0).toLocaleString(),
    },
  ]

  return (
    <div className='grid gap-3 sm:grid-cols-3 sm:gap-4'>
      {stats.map((item) => (
        <div key={item.key} className={CARD_CLASS}>
          <span className='text-muted-foreground relative text-sm'>
            {item.label}
          </span>
          {props.loading ? (
            <Skeleton className='h-9 w-36' />
          ) : (
            <span
              className={cn(
                'relative text-2xl font-bold tracking-tight break-all tabular-nums sm:text-3xl'
              )}
            >
              {item.value}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
