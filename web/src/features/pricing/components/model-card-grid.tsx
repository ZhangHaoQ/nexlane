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
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { getPerfMetricsSummary } from '@/features/performance-metrics/api'

import { DEFAULT_PRICING_PAGE_SIZE, DEFAULT_TOKEN_UNIT } from '../constants'
import type { PricingModel, TokenUnit } from '../types'
import { ModelCard } from './model-card'
import type { ModelPerfBadgeData } from './model-perf-badge'

export interface ModelCardGridProps {
  models: PricingModel[]
  onModelClick: (modelName: string) => void
  priceRate?: number
  usdExchangeRate?: number
  tokenUnit?: TokenUnit
  showRechargePrice?: boolean
  selectedGroup?: string
}

export function ModelCardGrid(props: ModelCardGridProps) {
  const { t } = useTranslation()
  const [pagination, setPagination] = useState({
    page: 1,
    resultSetKey: '',
  })
  const pageSize = DEFAULT_PRICING_PAGE_SIZE
  const tokenUnit = props.tokenUnit ?? DEFAULT_TOKEN_UNIT
  const totalPages = Math.max(1, Math.ceil(props.models.length / pageSize))
  const resultSetKey = useMemo(
    () =>
      props.models
        .map((model) => `${model.id}:${model.model_name}`)
        .join('\u0000'),
    [props.models]
  )
  const currentPage =
    pagination.resultSetKey === resultSetKey
      ? Math.min(pagination.page, totalPages)
      : 1

  const perfQuery = useQuery({
    queryKey: ['perf-metrics-summary', 24],
    queryFn: () => getPerfMetricsSummary(24),
    staleTime: 60 * 1000,
    retry: false,
  })

  const pagedModels = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return props.models.slice(start, start + pageSize)
  }, [currentPage, pageSize, props.models])

  const perfMap = useMemo(() => {
    const map = new Map<string, ModelPerfBadgeData>()
    for (const model of perfQuery.data?.data?.models ?? []) {
      map.set(model.model_name, model)
    }
    return map
  }, [perfQuery.data])

  if (props.models.length === 0) {
    return null
  }

  return (
    <div className='space-y-4'>
      <ul
        aria-label={t('Model results')}
        className='bg-card grid list-none grid-cols-1 overflow-hidden rounded-2xl p-0 shadow-[0_0_0_1px_var(--border)] min-[1920px]:grid-cols-3 lg:grid-cols-2'
      >
        {pagedModels.map((model) => (
          <ModelCard
            key={model.id ?? model.model_name}
            model={model}
            tokenUnit={tokenUnit}
            priceRate={props.priceRate}
            usdExchangeRate={props.usdExchangeRate}
            showRechargePrice={props.showRechargePrice}
            selectedGroup={props.selectedGroup}
            perf={perfMap.get(model.model_name || '')}
            onClick={() => props.onModelClick(model.model_name || '')}
          />
        ))}
      </ul>

      {totalPages > 1 && (
        <nav
          aria-label={t('Model catalog pagination')}
          className='text-muted-foreground border-border/60 flex flex-col items-center justify-between gap-3 border-t pt-4 text-sm sm:flex-row'
        >
          <p
            aria-live='polite'
            aria-atomic='true'
            className='text-muted-foreground'
          >
            {t('Page {{current}} of {{total}}', {
              current: currentPage,
              total: totalPages,
            })}
          </p>
          <div className='flex items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() =>
                setPagination({
                  page: Math.max(1, currentPage - 1),
                  resultSetKey,
                })
              }
              disabled={currentPage <= 1}
              className='h-11 gap-1.5 sm:h-8'
            >
              <ChevronLeft aria-hidden='true' className='size-4' />
              {t('Previous page')}
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() =>
                setPagination({
                  page: Math.min(totalPages, currentPage + 1),
                  resultSetKey,
                })
              }
              disabled={currentPage >= totalPages}
              className='h-11 gap-1.5 sm:h-8'
            >
              {t('Next page')}
              <ChevronRight aria-hidden='true' className='size-4' />
            </Button>
          </div>
        </nav>
      )}
    </div>
  )
}
