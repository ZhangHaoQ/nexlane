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
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber, formatQuota } from '@/lib/format'

import { getApiKeys } from '../api'
import { summarizeApiKeys, SUMMARY_PAGE_SIZE } from '../lib/api-keys-summary'
import { useApiKeys } from './api-keys-provider'

const CARD_CLASS =
  'bg-muted/60 flex min-h-28 flex-col justify-between gap-3 rounded-xl p-4 sm:p-5'

/** Headline counts across the account's keys, above the keys table. */
export function ApiKeysSummary() {
  const { t, i18n } = useTranslation()
  const { refreshTrigger } = useApiKeys()
  const summaryQuery = useQuery({
    queryKey: ['keys', 'summary', refreshTrigger],
    queryFn: async () => {
      const result = await getApiKeys({ p: 1, size: SUMMARY_PAGE_SIZE })
      return {
        items: result.success ? (result.data?.items ?? []) : [],
        total: result.success ? (result.data?.total ?? 0) : 0,
      }
    },
    staleTime: 30 * 1000,
  })
  const summary = summarizeApiKeys(
    summaryQuery.data?.items ?? [],
    Math.floor(Date.now() / 1000)
  )
  const partial = (summaryQuery.data?.total ?? 0) > SUMMARY_PAGE_SIZE
  const cards = [
    {
      label: t('Active keys'),
      value: formatNumber(summary.active, i18n.language),
    },
    { label: t('Total spent'), value: formatQuota(summary.usedQuota) },
    {
      label: t('Running low'),
      value: formatNumber(summary.runningLow, i18n.language),
    },
    {
      label: t('Unused for 7 days'),
      value: formatNumber(summary.idle, i18n.language),
    },
  ]

  return (
    <div className='mb-5 flex flex-col gap-2'>
      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        {cards.map((card) => (
          <div key={card.label} className={CARD_CLASS}>
            <span className='text-muted-foreground text-sm'>{card.label}</span>
            {summaryQuery.isLoading ? (
              <Skeleton className='h-7 w-16' />
            ) : (
              <span className='text-2xl font-bold tabular-nums'>
                {card.value}
              </span>
            )}
          </div>
        ))}
      </div>
      {partial ? (
        <p className='text-muted-foreground text-xs'>
          {t('Counts cover your {{count}} most recent keys.', {
            count: SUMMARY_PAGE_SIZE,
          })}
        </p>
      ) : null}
    </div>
  )
}
