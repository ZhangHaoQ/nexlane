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
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  Code2,
  GitCompare,
  MessageSquare,
} from 'lucide-react'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { buttonVariants } from '@/components/ui/button'
import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

import { getModelDisplayName } from '../lib/model-display-name'
import { getVendorAccent } from '../lib/vendor-accent'
import type { PricingModel } from '../types'
import { ModelBillingModeBadge } from './model-billing-mode-badge'
import {
  formatCatalogYearMonth,
  formatModalityList,
  normalizeCatalogItems,
  scrollToModelSection,
} from './model-details-catalog'

export type ModelDetailsVariant = 'page' | 'drawer'

export function ModelDetailsHeader(props: {
  model: PricingModel
  variant: ModelDetailsVariant
}) {
  const { t } = useTranslation()
  const model = props.model
  const isPage = props.variant === 'page'
  const modelIconKey = model.icon || model.vendor_icon
  const modelIcon = modelIconKey ? getLobeIcon(modelIconKey, 30) : null
  const initial = model.model_name.charAt(0).toUpperCase() || '?'
  const description = model.description || model.vendor_description || null
  const accent = getVendorAccent(model.vendor_name, modelIconKey)
  const inputModalities = normalizeCatalogItems(model.input_modalities)
  const outputModalities = normalizeCatalogItems(model.output_modalities)
  const releaseDate = formatCatalogYearMonth(model.release_date)
  const endpoints = (model.supported_endpoint_types ?? []).map((e) =>
    e.toLowerCase()
  )
  const isChatCapable =
    endpoints.length === 0 ||
    endpoints.some(
      (e) =>
        !e.includes('video') &&
        !e.includes('image') &&
        !e.includes('embedding') &&
        !e.includes('rerank') &&
        !e.includes('audio')
    )
  const actionClassName = cn(
    buttonVariants({ variant: 'outline', size: 'sm' }),
    'h-9 px-3'
  )

  return (
    <header className='space-y-4'>
      {isPage && (
        <Link
          to='/pricing'
          className='text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-9 items-center gap-1.5 rounded-sm text-xs font-medium outline-none focus-visible:ring-2'
        >
          <ArrowLeft aria-hidden='true' className='size-3.5' />
          {t('Back to Models')}
        </Link>
      )}

      <div
        style={{ '--card-accent': accent } as CSSProperties}
        className='bg-card relative isolate space-y-4 overflow-hidden rounded-2xl p-5 shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.04)] sm:p-6'
      >
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_120%_at_0%_0%,color-mix(in_oklab,var(--card-accent)_20%,transparent),transparent_65%),radial-gradient(50%_90%_at_100%_100%,color-mix(in_oklab,var(--card-accent)_8%,transparent),transparent_70%)]'
        />
        <div className='flex flex-col gap-4 @2xl/details:flex-row @2xl/details:items-start @2xl/details:justify-between'>
          <div className='flex min-w-0 items-center gap-4'>
            <div className='flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--card-accent)_16%,var(--card))] shadow-[inset_0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_35%,transparent),0_14px_30px_-16px_color-mix(in_oklab,var(--card-accent)_70%,transparent)]'>
              {modelIcon || (
                <span className='text-muted-foreground text-base font-bold'>
                  {initial}
                </span>
              )}
            </div>
            <div className='min-w-0'>
              {model.vendor_name && (
                <p className='text-[13px] font-medium text-[color-mix(in_oklab,var(--card-accent)_70%,var(--foreground))]'>
                  {model.vendor_name}
                </p>
              )}
              <h1 className='text-2xl leading-tight font-semibold tracking-[-0.02em] break-words sm:text-[1.75rem]'>
                {getModelDisplayName(model.model_name)}
              </h1>
              <div className='mt-1.5 flex flex-wrap items-center gap-2'>
                <span className='bg-background/60 text-foreground/80 inline-flex max-w-full items-center gap-1 rounded-md py-0.5 pr-0.5 pl-2 font-mono text-xs shadow-[inset_0_0_0_0.5px_var(--border)]'>
                  <span className='truncate'>{model.model_name}</span>
                  <CopyButton
                    value={model.model_name || ''}
                    className='size-6'
                    iconClassName='size-3'
                    tooltip={t('Copy model name')}
                    successTooltip={t('Copied!')}
                    aria-label={t('Copy model name')}
                  />
                </span>
                <ModelBillingModeBadge model={model} />
              </div>
            </div>
          </div>

          <div className='flex shrink-0 flex-wrap items-center gap-2'>
            {isPage && (
              <button
                type='button'
                className={actionClassName}
                onClick={() => scrollToModelSection('model-compare')}
              >
                <GitCompare aria-hidden='true' />
                {t('Compare')}
              </button>
            )}
            <button
              type='button'
              className={
                isChatCapable
                  ? actionClassName
                  : cn(buttonVariants({ size: 'sm' }), 'h-9 px-3')
              }
              onClick={() => scrollToModelSection('model-api')}
            >
              <Code2 aria-hidden='true' />
              {t('API request')}
            </button>
            {isChatCapable && (
              <Link
                to='/playground'
                className={cn(buttonVariants({ size: 'sm' }), 'h-9 px-3')}
              >
                <MessageSquare aria-hidden='true' />
                {t('Chat')}
              </Link>
            )}
            {!isPage && (
              <Link
                to='/pricing/$modelId'
                params={{ modelId: model.model_name }}
                className={actionClassName}
              >
                {t('Open full page')}
                <ArrowUpRight aria-hidden='true' />
              </Link>
            )}
          </div>
        </div>

        {description && (
          <p className='text-muted-foreground max-w-3xl text-sm leading-relaxed'>
            {description}
          </p>
        )}

        <dl className='text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs'>
          {inputModalities.length > 0 && (
            <div className='flex items-center gap-1.5'>
              <dt>{t('Input')}</dt>
              <dd className='text-foreground font-medium'>
                {formatModalityList(inputModalities, t)}
              </dd>
            </div>
          )}
          {outputModalities.length > 0 && (
            <div className='flex items-center gap-1.5'>
              <dt>{t('Output')}</dt>
              <dd className='text-foreground font-medium'>
                {formatModalityList(outputModalities, t)}
              </dd>
            </div>
          )}
          {releaseDate && (
            <div className='flex items-center gap-1.5'>
              <dt className='inline-flex items-center gap-1'>
                <CalendarClock aria-hidden='true' className='size-3' />
                {t('Released')}
              </dt>
              <dd className='text-foreground font-medium'>{releaseDate}</dd>
            </div>
          )}
        </dl>
      </div>
    </header>
  )
}
