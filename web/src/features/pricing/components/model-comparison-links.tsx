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

import { getModelDisplayName } from '../lib/model-display-name'
import {
  formatCatalogTokenCount,
  selectModelComparisonCandidates,
} from '../lib/model-helpers'
import type { PricingModel } from '../types'

export function ModelComparisonLinks(props: {
  currentModel: PricingModel
  models: readonly PricingModel[]
}) {
  const { t } = useTranslation()
  const candidates = useMemo(
    () => selectModelComparisonCandidates(props.currentModel, props.models),
    [props.currentModel, props.models]
  )

  if (candidates.length === 0) return null

  return (
    <section
      aria-labelledby='model-comparison-title'
      className='border-border/50 mt-16 border-t pt-12'
    >
      <div className='max-w-2xl'>
        <h2
          id='model-comparison-title'
          className='text-2xl font-bold tracking-tight text-balance sm:text-3xl'
        >
          {t('Compare other models')}
        </h2>
        <p className='text-muted-foreground mt-3 text-sm leading-7'>
          {t(
            'Review additional models by provider, context window, and endpoint support before choosing a model for production.'
          )}
        </p>
      </div>

      <div className='mt-6 grid gap-3 md:grid-cols-3'>
        {candidates.map((model) => {
          const contextLength = formatCatalogTokenCount(model.context_length)
          const endpoints = (model.supported_endpoint_types || []).slice(0, 2)

          return (
            <Link
              key={model.model_name}
              to='/pricing/$modelId'
              params={{ modelId: model.model_name }}
              preload='intent'
              className='group bg-card focus-visible:ring-ring flex min-h-32 flex-col rounded-2xl p-4 shadow-[0_0_0_0.5px_var(--border)] transition-shadow outline-none hover:shadow-[0_0_0_0.5px_color-mix(in_oklab,var(--foreground)_22%,transparent),0_10px_28px_-14px_rgb(0_0_0/0.25)] focus-visible:ring-2 focus-visible:ring-offset-2'
            >
              <span className='flex min-w-0 items-start justify-between gap-3'>
                <span className='min-w-0 text-sm font-semibold break-words'>
                  {getModelDisplayName(model.model_name)}
                </span>
                <ArrowRight
                  aria-hidden='true'
                  className='text-muted-foreground mt-0.5 size-4 shrink-0 transition-transform group-hover:translate-x-0.5'
                />
              </span>

              <span className='text-muted-foreground mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-5 text-xs'>
                {model.vendor_name ? <span>{model.vendor_name}</span> : null}
                {contextLength ? (
                  <span>
                    {t('Context')} {contextLength}
                  </span>
                ) : null}
              </span>
              {endpoints.length > 0 ? (
                <span className='text-muted-foreground/70 mt-1 line-clamp-1 text-[11px]'>
                  {endpoints.join(' · ')}
                </span>
              ) : null}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
