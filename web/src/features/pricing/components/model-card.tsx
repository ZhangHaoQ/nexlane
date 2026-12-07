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
import { ArrowUpRight, Copy } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import {
  formatLatency,
  formatThroughput,
} from '@/features/performance-metrics/lib/format'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

import { DEFAULT_TOKEN_UNIT } from '../constants'
import { getModelDisplayName } from '@/lib/model-display-name'
import { getVendorAccent } from '../lib/vendor-accent'
import type { PricingModel, TokenUnit } from '../types'
import { ModelCardPrice, ModelCardTags } from './model-card-specs'
import { ModelHealthTrack, type ModelPerfBadgeData } from './model-perf-badge'

export interface ModelCardProps {
  model: PricingModel
  /** Opens the in-page preview drawer; without it the card links to the page. */
  onClick?: () => void
  priceRate?: number
  usdExchangeRate?: number
  tokenUnit?: TokenUnit
  showRechargePrice?: boolean
  selectedGroup?: string
  perf?: ModelPerfBadgeData
  className?: string
}

/**
 * Catalog model card. Renders a list item so callers wrap it in a `<ul>`;
 * the grid draws the dividing lines between cells. The title is a readable
 * name derived from the model ID, and the raw ID sits below it for copying.
 */
export function ModelCard(props: ModelCardProps) {
  const { t } = useTranslation()
  const { copyToClipboard } = useCopyToClipboard()
  const modelName = props.model.model_name
  const displayName = getModelDisplayName(modelName)
  const detailsLabel = t('View {{modelName}} details', { modelName })
  const copyLabel = t('Copy {{modelName}} model ID', { modelName })
  const vendorName = props.model.vendor_name
  const modelIconKey = props.model.icon || props.model.vendor_icon
  const modelIcon = modelIconKey ? getLobeIcon(modelIconKey, 24) : null
  const initial = displayName.charAt(0).toUpperCase() || '?'
  const description = props.model.description?.trim()
  const accent = getVendorAccent(vendorName, modelIconKey)
  const fullName = vendorName ? `${vendorName}: ${displayName}` : displayName
  const titleClassName =
    'text-foreground focus-visible:ring-ring max-w-full cursor-pointer truncate rounded-sm text-start outline-none after:absolute after:inset-0 focus-visible:ring-2'
  const titleContent = displayName
  const specProps = {
    model: props.model,
    tokenUnit: props.tokenUnit ?? DEFAULT_TOKEN_UNIT,
    priceRate: props.priceRate ?? 1,
    usdExchangeRate: props.usdExchangeRate ?? 1,
    showRechargePrice: props.showRechargePrice ?? false,
    selectedGroup: props.selectedGroup,
  }
  const perf =
    props.perf && (props.perf.recent_success_rates?.length ?? 0) > 0
      ? props.perf
      : undefined

  return (
    <li
      style={{ '--card-accent': accent } as CSSProperties}
      className={cn(
        'group/card bg-card border-border/80 hover:border-foreground/20 relative isolate flex flex-col overflow-hidden rounded-2xl border p-5 transition-[border-color,box-shadow] duration-200 hover:shadow-[0_6px_24px_-12px_color-mix(in_oklab,var(--card-accent)_45%,transparent)] sm:p-6',
        props.className
      )}
    >
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_0%_0%,color-mix(in_oklab,var(--card-accent)_16%,transparent),transparent_70%)] opacity-0 transition-opacity duration-300 group-hover/card:opacity-100'
      />
      <div className='flex items-start gap-3.5 [@media(hover:none)]:pe-24'>
        <span className='flex size-11 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--card-accent)_14%,var(--card))] shadow-[inset_0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_30%,transparent)]'>
          {modelIcon || (
            <span className='text-muted-foreground text-sm font-bold'>
              {initial}
            </span>
          )}
        </span>
        <div className='min-w-0 flex-1'>
          <h3 className='truncate text-[17px] leading-6 font-semibold tracking-[-0.015em]'>
            {props.onClick ? (
              <button
                type='button'
                onClick={props.onClick}
                title={fullName}
                className={titleClassName}
              >
                {titleContent}
              </button>
            ) : (
              <Link
                to='/pricing/$modelId'
                params={{ modelId: modelName }}
                title={fullName}
                className={titleClassName}
              >
                {titleContent}
              </Link>
            )}
          </h3>
          <div className='text-muted-foreground flex min-w-0 items-center gap-1 text-xs leading-5'>
            <span className='truncate font-mono text-[11.5px]'>
              {modelName}
            </span>
            <button
              type='button'
              onClick={(event) => {
                event.stopPropagation()
                copyToClipboard(modelName)
              }}
              aria-label={copyLabel}
              title={copyLabel}
              className='hover:text-foreground hover:bg-muted focus-visible:ring-ring/40 relative z-10 inline-flex size-11 shrink-0 items-center justify-center rounded transition-colors outline-none focus-visible:ring-2 sm:size-5'
            >
              <Copy aria-hidden='true' className='size-3' />
            </button>
          </div>
        </div>
        <Link
          to='/pricing/$modelId'
          params={{ modelId: modelName }}
          aria-label={detailsLabel}
          title={detailsLabel}
          className='bg-foreground text-background focus-visible:ring-ring/40 absolute end-5 top-5 z-10 inline-flex h-11 shrink-0 items-center gap-1 rounded-lg px-3 text-[13px] font-medium transition-opacity outline-none focus-visible:opacity-100 focus-visible:ring-2 sm:end-6 sm:top-6 sm:h-8 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100'
        >
          {t('Details')}
          <ArrowUpRight aria-hidden='true' className='size-3.5' />
        </Link>
      </div>

      <ModelCardTags {...specProps} />

      {perf ? (
        <dl className='mt-4 grid grid-cols-2 gap-x-6 tabular-nums'>
          <div className='flex items-baseline gap-1.5'>
            <dd className='text-[19px] font-semibold tracking-[-0.02em]'>
              {formatLatency(perf.avg_latency_ms)}
            </dd>
            <dt className='text-muted-foreground order-last text-xs'>
              {t('Average latency')}
            </dt>
          </div>
          <div className='flex items-baseline gap-1.5'>
            <dd className='text-[19px] font-semibold tracking-[-0.02em]'>
              {Number.isFinite(perf.success_rate)
                ? `${perf.success_rate.toFixed(2)}%`
                : '-'}
            </dd>
            <dt className='text-muted-foreground order-last text-xs'>
              {t('Success rate')}
            </dt>
          </div>
        </dl>
      ) : null}

      {description ? (
        <p className='text-foreground/80 mt-3 line-clamp-2 text-[13.5px] leading-[1.4rem]'>
          {description}
        </p>
      ) : null}

      <div className='mt-5 flex flex-1 flex-col'>
        <ModelCardPrice {...specProps} />
      </div>

      {perf ? (
        <div className='flex items-end justify-between gap-4 pt-4 text-xs tabular-nums'>
          <span className='text-muted-foreground'>
            {t('Throughput')}{' '}
            <span className='text-foreground'>
              {formatThroughput(perf.avg_tps)}
            </span>
          </span>
          <ModelHealthTrack perf={perf} />
        </div>
      ) : null}
    </li>
  )
}
