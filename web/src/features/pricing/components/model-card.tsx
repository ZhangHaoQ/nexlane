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
import { ArrowUpRight, Copy, MessageSquare } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import {
  formatLatency,
  formatThroughput,
} from '@/features/performance-metrics/lib/format'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { getLobeIcon } from '@/lib/lobe-icon'
import { getModelDisplayName } from '@/lib/model-display-name'
import { cn } from '@/lib/utils'

import { DEFAULT_TOKEN_UNIT } from '../constants'
import { getVendorAccent } from '../lib/vendor-accent'
import type { PricingModel, TokenUnit } from '../types'
import { ModelCardHeadline, ModelCardSpecGrid } from './model-card-specs'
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

const NON_CHAT_ENDPOINT = /video|image|embedding|rerank|audio/

/**
 * Catalog model card. Renders a list item so callers wrap it in a `<ul>`;
 * the grid draws the dividing lines between cells. Reading order: who and
 * what (header), how it performs (headline figures), what it is
 * (description), then the spec sheet and its recent health.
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
  const modelIcon = modelIconKey ? getLobeIcon(modelIconKey, 22) : null
  const initial = displayName.charAt(0).toUpperCase() || '?'
  const description = props.model.description?.trim()
  const accent = getVendorAccent(vendorName, modelIconKey)
  const fullName = vendorName ? `${vendorName}: ${displayName}` : displayName
  const titleClassName =
    'text-foreground focus-visible:ring-ring max-w-full cursor-pointer truncate rounded-sm text-start outline-none after:absolute after:inset-0 focus-visible:ring-2'
  const endpoints = (props.model.supported_endpoint_types ?? []).map((e) =>
    e.toLowerCase()
  )
  const isChatCapable =
    endpoints.length === 0 || endpoints.some((e) => !NON_CHAT_ENDPOINT.test(e))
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
  const actionClassName =
    'focus-visible:ring-ring/40 inline-flex h-11 shrink-0 items-center gap-1 rounded-lg px-3 text-[13px] font-semibold transition-colors outline-none focus-visible:ring-2 sm:h-8'

  return (
    <li
      style={{ '--card-accent': accent } as CSSProperties}
      className={cn(
        'group/card bg-card border-border/70 hover:bg-muted/25 relative isolate flex flex-col gap-4 border-e border-b p-5 transition-colors duration-200 sm:p-6',
        props.className
      )}
    >
      <div className='flex items-start gap-3'>
        <span className='flex size-10 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--card-accent)_14%,var(--card))] shadow-[inset_0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_30%,transparent)]'>
          {modelIcon || (
            <span className='text-muted-foreground text-sm font-bold'>
              {initial}
            </span>
          )}
        </span>
        <div className='min-w-0 flex-1'>
          <h3 className='truncate text-base leading-6 font-semibold tracking-[-0.01em]'>
            {props.onClick ? (
              <button
                type='button'
                onClick={props.onClick}
                title={fullName}
                className={titleClassName}
              >
                {displayName}
              </button>
            ) : (
              <Link
                to='/pricing/$modelId'
                params={{ modelId: modelName }}
                title={fullName}
                className={titleClassName}
              >
                {displayName}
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
        <div className='relative z-10 flex shrink-0 items-center gap-1.5 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/card:opacity-100 [@media(hover:hover)]:group-hover/card:opacity-100'>
          {isChatCapable ? (
            <Link
              to='/playground'
              className={cn(
                actionClassName,
                'bg-muted text-foreground hover:bg-muted/70'
              )}
            >
              <MessageSquare aria-hidden='true' className='size-3.5' />
              {t('Chat')}
            </Link>
          ) : null}
          <Link
            to='/pricing/$modelId'
            params={{ modelId: modelName }}
            aria-label={detailsLabel}
            title={detailsLabel}
            className={cn(
              actionClassName,
              'bg-foreground text-background hover:bg-foreground/85'
            )}
          >
            {t('Details')}
            <ArrowUpRight aria-hidden='true' className='size-3.5' />
          </Link>
        </div>
      </div>

      <ModelCardHeadline {...specProps} />

      {description ? (
        <p className='text-foreground/80 line-clamp-2 text-[13px] leading-5'>
          {description}
        </p>
      ) : null}

      <ModelCardSpecGrid {...specProps} />

      <div className='border-border/60 mt-auto flex items-center justify-between gap-4 border-t pt-3.5 text-xs tabular-nums'>
        <span className='text-muted-foreground flex min-w-0 gap-3 truncate'>
          {perf ? (
            <>
              <span>
                {t('Latency')}{' '}
                <span className='text-foreground'>
                  {formatLatency(perf.avg_latency_ms)}
                </span>
              </span>
              <span>
                {t('Throughput')}{' '}
                <span className='text-foreground'>
                  {formatThroughput(perf.avg_tps)}
                </span>
              </span>
            </>
          ) : (
            t('Recent availability')
          )}
        </span>
        <span className='flex shrink-0 items-center gap-2.5'>
          <span className='text-foreground font-medium'>
            {perf && Number.isFinite(perf.success_rate)
              ? `${perf.success_rate.toFixed(2)}%`
              : '—'}
          </span>
          <ModelHealthTrack perf={perf} compact />
        </span>
      </div>
    </li>
  )
}
