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
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import {
  buildModelBreakdown,
  type ModelBreakdownMetric,
} from '@/features/dashboard/lib/model-breakdown'
import type { QuotaDataItem } from '@/features/dashboard/types'
import { formatNumber, formatQuota } from '@/lib/format'
import { ModelIcon } from '@/components/model-icon'
import { getModelDisplayName } from '@/lib/model-display-name'

/** Per-model totals for the selected range, with each model's share. */
export function ModelBreakdownTable(props: {
  data: QuotaDataItem[]
  loading: boolean
  metric: ModelBreakdownMetric
}) {
  const { t, i18n } = useTranslation()
  const rows = useMemo(
    () => buildModelBreakdown(props.data, props.metric),
    [props.data, props.metric]
  )
  const shareKey = props.metric === 'cost' ? 'quota' : 'tokens'
  const total = rows.reduce((sum, row) => sum + row[shareKey], 0)

  return (
    <section className='flex flex-col gap-3'>
      <h2 className='text-base font-semibold'>{t('Model breakdown')}</h2>
      <div className='overflow-x-auto rounded-2xl border'>
        <table className='w-full min-w-[42rem] text-sm'>
          <thead>
            <tr className='bg-muted/40 text-muted-foreground text-left text-xs'>
              <th className='px-4 py-3 font-semibold'>{t('Model')}</th>
              <th className='px-4 py-3 text-right font-semibold'>
                {t('Requests')}
              </th>
              <th className='px-4 py-3 text-right font-semibold'>
                {t('Tokens')}
              </th>
              <th className='px-4 py-3 text-right font-semibold'>
                {t('Cost')}
              </th>
              <th className='w-56 px-4 py-3 font-semibold'>{t('Share')}</th>
            </tr>
          </thead>
          <tbody>
            {props.loading ? (
              <tr>
                <td colSpan={5} className='px-4 py-3'>
                  <Skeleton className='h-8 w-full' />
                </td>
              </tr>
            ) : null}
            {!props.loading && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className='text-muted-foreground px-4 py-6 text-center text-sm'
                >
                  {t('No usage in this range.')}
                </td>
              </tr>
            ) : null}
            {props.loading
              ? null
              : rows.map((row) => {
                  const share = total > 0 ? (row[shareKey] / total) * 100 : 0
                  return (
                    <tr key={row.model} className='border-t'>
                      <td
                        className='max-w-[18rem] px-4 py-3 text-xs'
                        title={row.model}
                      >
                        <span className='flex min-w-0 items-center gap-2'>
                          <ModelIcon model={row.model} />
                          <span className='truncate'>
                            {getModelDisplayName(row.model)}
                          </span>
                        </span>
                      </td>
                      <td className='text-muted-foreground px-4 py-3 text-right tabular-nums'>
                        {formatNumber(row.requests, i18n.language)}
                      </td>
                      <td className='text-muted-foreground px-4 py-3 text-right tabular-nums'>
                        {formatNumber(row.tokens, i18n.language)}
                      </td>
                      <td className='px-4 py-3 text-right tabular-nums'>
                        {formatQuota(row.quota)}
                      </td>
                      <td className='px-4 py-3'>
                        <div className='flex items-center gap-3'>
                          <div
                            role='progressbar'
                            aria-label={t('{{model}} share', {
                              model: row.model,
                            })}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(share)}
                            className='bg-muted h-1.5 flex-1 overflow-hidden rounded-full'
                          >
                            <div
                              className='bg-primary h-full rounded-full'
                              style={{ width: `${share}%` }}
                            />
                          </div>
                          <span className='text-muted-foreground w-12 text-right text-xs tabular-nums'>
                            {share.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
