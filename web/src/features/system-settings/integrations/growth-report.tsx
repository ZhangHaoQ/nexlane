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
import { useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

type GrowthReport = {
  registrations: number
  key_creators: number
  paying_users: number
  successful_topups: number
  active_api_users: number
  api_requests: number
  usage_logging_enabled: boolean
  events: { name: string; path: string; source: string; count: number }[]
}
export function GrowthReportPanel() {
  const { t } = useTranslation()
  const report = useQuery({
    queryKey: ['growth-report', 30],
    queryFn: async () => {
      const { data } = await api.get<{
        success: boolean
        data: GrowthReport
        message?: string
      }>('/api/growth/report?days=30', {
        skipBusinessError: true,
        skipErrorHandler: true,
      })
      if (!data.success) {
        throw new Error(data.message || 'Unable to load analytics')
      }
      return data.data
    },
    staleTime: 60_000,
  })
  const testAlert = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ success: boolean; message: string }>(
        '/api/growth/test-alert',
        {},
        { skipBusinessError: true, skipErrorHandler: true }
      )
      if (!data.success) throw new Error(data.message)
      return data.message
    },
    onSuccess: (message) => toast.success(message),
    onError: () =>
      toast.error(
        t(
          'Alert delivery failed. Check the notification destination and SMTP configuration.'
        )
      ),
  })
  const counts: [string, number][] = report.data
    ? [
        ['Registrations', report.data.registrations],
        ['Users creating API keys', report.data.key_creators],
        ['Active API users', report.data.active_api_users],
        ['Recorded API requests', report.data.api_requests],
        ['Paying users', report.data.paying_users],
        ['Completed top-ups', report.data.successful_topups],
      ]
    : []
  return (
    <section className='space-y-4 rounded-xl border p-5'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h3 className='font-medium'>
          {t('Operations analytics — last 30 days')}
        </h3>
        <div className='flex gap-2'>
          <Button
            type='button'
            variant='outline'
            disabled={report.isFetching}
            onClick={() => void report.refetch()}
          >
            {t('Refresh')}
          </Button>
          <Button
            type='button'
            variant='outline'
            disabled={testAlert.isPending}
            onClick={() => testAlert.mutate()}
          >
            {t('Send test alert')}
          </Button>
        </div>
      </div>
      <p className='text-muted-foreground text-sm'>
        {t(
          'Period totals, not a linked conversion funnel. Account metrics exclude administrators. API usage depends on retained usage logs. Deleted keys and accounts may reduce historical counts.'
        )}
      </p>
      {report.isLoading && <p>{t('Loading...')}</p>}
      {report.isError && <p role='alert'>{t('Unable to load analytics')}</p>}
      {report.data && (
        <>
          {!report.data.usage_logging_enabled && (
            <p role='alert'>
              {t(
                'Usage logging is disabled; API activity totals may be incomplete.'
              )}
            </p>
          )}
          <dl className='grid gap-4 sm:grid-cols-3'>
            {counts.map(([label, value]) => (
              <div key={label}>
                <dt className='text-muted-foreground text-sm'>{t(label)}</dt>
                <dd className='text-2xl font-semibold'>
                  {value.toLocaleString()}
                </dd>
              </div>
            ))}
          </dl>
          <p className='text-muted-foreground text-sm'>
            {t(
              'Browser events are anonymous counts, not unique visitors. Source labels reflect only the current page UTM source; bots and blockers affect totals. Events are deleted after 90 days by the daily cleanup task.'
            )}
          </p>
          <div className='max-h-80 overflow-auto'>
            <table className='w-full text-left text-sm'>
              <thead>
                <tr>
                  {['Event', 'Page', 'Source', 'Count'].map((label) => (
                    <th className='p-2' key={label}>
                      {t(label)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.data.events.map((row) => (
                  <tr
                    className='border-t'
                    key={`${row.name}:${row.path}:${row.source}`}
                  >
                    <td className='p-2'>{row.name}</td>
                    <td className='p-2'>{row.path}</td>
                    <td className='p-2'>{row.source}</td>
                    <td className='p-2'>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.data.events.length === 0 && (
            <p>{t('No browser events recorded yet.')}</p>
          )}
        </>
      )}
    </section>
  )
}
