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
import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { StatusBadge } from '@/components/status-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { getUserLogs } from '@/features/usage-logs/api'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import { ModelIcon } from '@/components/model-icon'
import { getModelDisplayName } from '@/lib/model-display-name'
import {
  formatNumber,
  formatQuota,
  formatTimestampRelative,
} from '@/lib/format'

const RECENT_LOG_COUNT = 6
// Other log types (top-ups, logins, system notes) share the same feed, so
// fetch a wider page and keep only relay requests.
const RECENT_LOG_FETCH_SIZE = 30
// Mirror model.LogTypeConsume and model.LogTypeError on the backend.
const LOG_TYPE_CONSUME = 2
const LOG_TYPE_ERROR = 5

const CARD_CLASS = 'bg-card flex min-w-0 flex-col rounded-2xl border'
const HEADER_CLASS =
  'flex items-center justify-between gap-3 px-4 pt-4 pb-3 sm:px-5'
const LINK_CLASS =
  'text-primary focus-visible:ring-ring/40 inline-flex min-h-9 items-center gap-1 rounded-md text-sm font-semibold outline-none focus-visible:ring-2'

/** The account's latest relay requests, linked to the full usage logs. */
export function RecentRequestsPanel() {
  const { t, i18n } = useTranslation()
  const logsQuery = useQuery({
    queryKey: ['dashboard', 'overview', 'recent-logs'],
    queryFn: async () => {
      const result = await getUserLogs({
        p: 1,
        page_size: RECENT_LOG_FETCH_SIZE,
      })
      if (!result.success) return []
      return ((result.data?.items as UsageLog[] | undefined) ?? [])
        .filter(
          (log) => log.type === LOG_TYPE_CONSUME || log.type === LOG_TYPE_ERROR
        )
        .slice(0, RECENT_LOG_COUNT)
    },
    staleTime: 30 * 1000,
  })
  const logs = logsQuery.data ?? []

  return (
    <section aria-labelledby='overview-logs-title' className={CARD_CLASS}>
      <div className={HEADER_CLASS}>
        <h3 id='overview-logs-title' className='text-base font-semibold'>
          {t('Recent requests')}
        </h3>
        <Link to='/usage-logs' className={LINK_CLASS}>
          {t('All logs')}
          <ArrowRight aria-hidden='true' className='size-4' />
        </Link>
      </div>
      {logsQuery.isLoading ? (
        <div className='flex flex-col gap-2 px-4 pb-4 sm:px-5'>
          <Skeleton className='h-9 w-full' />
          <Skeleton className='h-9 w-full' />
          <Skeleton className='h-9 w-full' />
        </div>
      ) : null}
      {!logsQuery.isLoading && logs.length === 0 ? (
        <p className='text-muted-foreground px-4 pb-5 text-sm sm:px-5'>
          {t('No requests yet. Send one from the playground or your app.')}
        </p>
      ) : null}
      {logs.length > 0 ? (
        <div className='overflow-x-auto'>
          <table className='w-full min-w-[40rem] text-sm'>
            <thead>
              <tr className='bg-muted/40 text-muted-foreground text-left text-xs'>
                <th className='px-4 py-2.5 font-semibold sm:px-5'>
                  {t('Time')}
                </th>
                <th className='px-3 py-2.5 font-semibold'>{t('Model')}</th>
                <th className='px-3 py-2.5 font-semibold'>{t('Key')}</th>
                <th className='px-3 py-2.5 font-semibold'>{t('Tokens')}</th>
                <th className='px-3 py-2.5 font-semibold'>{t('Cost')}</th>
                <th className='px-4 py-2.5 font-semibold sm:px-5'>
                  {t('Status')}
                </th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const failed = log.type === LOG_TYPE_ERROR
                return (
                  <tr key={log.id} className='border-t'>
                    <td className='text-muted-foreground px-4 py-2.5 whitespace-nowrap sm:px-5'>
                      {formatTimestampRelative(
                        log.created_at,
                        'seconds',
                        i18n.language
                      )}
                    </td>
                    <td
                      className='max-w-[14rem] px-3 py-2.5 text-xs'
                      title={log.model_name || undefined}
                    >
                      {log.model_name ? (
                        <span className='flex min-w-0 items-center gap-2'>
                          <ModelIcon model={log.model_name} />
                          <span className='truncate'>
                            {getModelDisplayName(log.model_name)}
                          </span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className='max-w-[10rem] truncate px-3 py-2.5'>
                      {log.token_name || '—'}
                    </td>
                    <td className='px-3 py-2.5 font-mono text-xs tabular-nums'>
                      {formatNumber(log.prompt_tokens + log.completion_tokens)}
                    </td>
                    <td className='px-3 py-2.5 font-mono text-xs tabular-nums'>
                      {formatQuota(log.quota)}
                    </td>
                    <td className='px-4 py-2.5 sm:px-5'>
                      <StatusBadge
                        label={failed ? t('Failed') : t('Success')}
                        variant={failed ? 'danger' : 'success'}
                        copyable={false}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}
