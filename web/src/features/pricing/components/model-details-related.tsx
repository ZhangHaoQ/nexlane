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
import { ArrowRight } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { getLobeIcon } from '@/lib/lobe-icon'

import { isDynamicPricingModel } from '../lib/dynamic-price'
import { getModelDisplayName } from '../lib/model-display-name'
import {
  formatCatalogTokenCount,
  isTokenBasedModel,
  selectModelComparisonCandidates,
} from '../lib/model-helpers'
import { formatPrice, formatRequestPrice } from '../lib/price'
import type { PricingModel, TokenUnit } from '../types'
import { ModelBillingModeBadge } from './model-billing-mode-badge'

const RELATED_MODEL_LIMIT = 6

/**
 * Other catalog models from the same provider. Models already listed by the
 * comparison section are skipped so the two link blocks never repeat.
 */
export function ModelDetailsRelated(props: {
  currentModel: PricingModel
  models: readonly PricingModel[]
  tokenUnit: TokenUnit
  priceRate: number
  usdExchangeRate: number
  showRechargePrice: boolean
}) {
  const { t } = useTranslation()
  const vendorName = props.currentModel.vendor_name?.trim() || ''
  const related = useMemo(() => {
    if (!vendorName) return []
    const comparisonNames = new Set(
      selectModelComparisonCandidates(props.currentModel, props.models).map(
        (model) => model.model_name
      )
    )
    return props.models
      .filter(
        (model) =>
          model.vendor_name?.trim() === vendorName &&
          model.model_name !== props.currentModel.model_name &&
          !comparisonNames.has(model.model_name)
      )
      .slice(0, RELATED_MODEL_LIMIT)
  }, [props.currentModel, props.models, vendorName])

  if (related.length === 0) return null

  const tokenUnitLabel = props.tokenUnit === 'K' ? '1K' : '1M'

  return (
    <section aria-labelledby='model-related-title' className='mt-12'>
      <h2
        id='model-related-title'
        className='text-lg font-semibold tracking-tight'
      >
        {t('More from {{vendor}}', { vendor: vendorName })}
      </h2>
      <ul className='mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
        {related.map((model) => {
          const iconKey = model.icon || model.vendor_icon
          const contextLength = formatCatalogTokenCount(model.context_length)
          const showTokenPrices =
            isTokenBasedModel(model) && !isDynamicPricingModel(model)

          return (
            <li key={model.model_name}>
              <Link
                to='/pricing/$modelId'
                params={{ modelId: model.model_name }}
                preload='intent'
                className='group bg-card focus-visible:ring-ring flex h-full flex-col rounded-2xl p-4 shadow-[0_0_0_0.5px_var(--border)] transition-shadow outline-none hover:shadow-[0_0_0_0.5px_color-mix(in_oklab,var(--foreground)_22%,transparent),0_10px_28px_-14px_rgb(0_0_0/0.25)] focus-visible:ring-2 focus-visible:ring-offset-2'
              >
                <span className='flex min-w-0 items-center gap-2.5'>
                  <span className='bg-muted/50 flex size-8 shrink-0 items-center justify-center rounded-lg'>
                    {iconKey ? getLobeIcon(iconKey, 18) : null}
                  </span>
                  <span className='min-w-0 flex-1 truncate text-sm font-semibold'>
                    {getModelDisplayName(model.model_name)}
                  </span>
                  <ArrowRight
                    aria-hidden='true'
                    className='text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5'
                  />
                </span>
                {model.description && (
                  <span className='text-muted-foreground mt-2 line-clamp-2 text-[13px] leading-relaxed'>
                    {model.description}
                  </span>
                )}
                <span className='mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs'>
                  {showTokenPrices ? (
                    <>
                      <span className='text-muted-foreground'>
                        {t('Input')}{' '}
                        <span className='text-foreground font-mono font-semibold'>
                          {formatPrice(
                            model,
                            'input',
                            props.tokenUnit,
                            props.showRechargePrice,
                            props.priceRate,
                            props.usdExchangeRate
                          )}
                        </span>
                      </span>
                      <span className='text-muted-foreground'>
                        {t('Output')}{' '}
                        <span className='text-foreground font-mono font-semibold'>
                          {formatPrice(
                            model,
                            'output',
                            props.tokenUnit,
                            props.showRechargePrice,
                            props.priceRate,
                            props.usdExchangeRate
                          )}
                        </span>
                      </span>
                      <span className='text-muted-foreground/60'>
                        / {tokenUnitLabel}
                      </span>
                    </>
                  ) : isTokenBasedModel(model) ? (
                    <ModelBillingModeBadge model={model} />
                  ) : (
                    <span className='text-muted-foreground'>
                      <span className='text-foreground font-mono font-semibold'>
                        {formatRequestPrice(
                          model,
                          props.showRechargePrice,
                          props.priceRate,
                          props.usdExchangeRate
                        )}
                      </span>{' '}
                      / {t('request')}
                    </span>
                  )}
                  {contextLength && (
                    <span className='text-muted-foreground'>
                      {t('Context')} {contextLength}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
