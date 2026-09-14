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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

type FeishuStatus = {
  configured: boolean
  queue: {
    pending: number
    retrying: number
    oldest_pending: number
    last_delivered: number
  }
}

export function FeishuOperationsPanel() {
  const { t } = useTranslation()
  const client = useQueryClient()
  const status = useQuery({
    queryKey: ['feishu-operations'],
    queryFn: async () => {
      const { data } = await api.get<{
        success: boolean
        data: FeishuStatus
      }>('/api/operations/feishu', {
        skipBusinessError: true,
        skipErrorHandler: true,
      })
      if (!data.success) throw new Error('Unable to load Feishu status')
      return data.data
    },
    refetchInterval: 15_000,
  })
  const test = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ success: boolean }>(
        '/api/operations/feishu/test',
        {},
        { skipBusinessError: true, skipErrorHandler: true }
      )
      if (!data.success) throw new Error('Unable to queue Feishu test')
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['feishu-operations'] })
    },
  })
  const formatTime = (timestamp: number) =>
    timestamp ? new Date(timestamp * 1000).toLocaleString() : t('None yet')

  return (
    <section className='space-y-4 rounded-xl border p-5'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h3 className='font-medium'>{t('Feishu operations notifications')}</h3>
        <div className='flex gap-2'>
          <Button
            type='button'
            variant='outline'
            disabled={status.isFetching}
            onClick={() => void status.refetch()}
          >
            {t('Refresh Feishu status')}
          </Button>
          <Button
            type='button'
            variant='outline'
            disabled={
              !status.data?.configured || status.isError || test.isPending
            }
            onClick={() => test.mutate()}
          >
            {t('Queue Feishu test')}
          </Button>
        </div>
      </div>
      <p className='text-muted-foreground text-sm'>
        {t(
          'Top-ups, payment risks, order backlog, channel balances, recorded API errors, task failures and a daily summary. Failed deliveries remain queued for retry.'
        )}
      </p>
      {status.isLoading && <p role='status'>{t('Loading...')}</p>}
      {status.isError && (
        <p role='alert'>{t('Unable to load Feishu status')}</p>
      )}
      {status.data && (
        <>
          <p>
            {status.data.configured
              ? t(
                  'Bot configured. Confirm receipt with a test; configuration alone does not confirm delivery.'
                )
              : t(
                  'No bot configured. Set the root account notification method to an official Feishu/Lark webhook, or ask the deployment administrator to configure a dedicated operations bot.'
                )}
          </p>
          <dl className='grid gap-4 sm:grid-cols-2'>
            <div>
              <dt>{t('Pending notifications')}</dt>
              <dd>{status.data.queue.pending}</dd>
            </div>
            <div>
              <dt>{t('Retrying notifications')}</dt>
              <dd>{status.data.queue.retrying}</dd>
            </div>
            <div>
              <dt>{t('Oldest pending notification')}</dt>
              <dd>{formatTime(status.data.queue.oldest_pending)}</dd>
            </div>
            <div>
              <dt>{t('Last accepted by Feishu')}</dt>
              <dd>{formatTime(status.data.queue.last_delivered)}</dd>
            </div>
          </dl>
        </>
      )}
      {test.isSuccess && (
        <p role='status'>
          {t('Test queued. Confirm receipt in the intended Feishu group.')}
        </p>
      )}
      {test.isError && (
        <p role='alert'>
          {t(
            'Unable to queue Feishu test. Check bot configuration and task status.'
          )}
        </p>
      )}
    </section>
  )
}
