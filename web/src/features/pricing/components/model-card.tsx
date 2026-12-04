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
import { ChevronRight, Copy } from 'lucide-react'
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
import { getVendorAccent } from '../lib/vendor-accent'
import type { PricingModel, TokenUnit } from '../types'
import { ModelCardSpecs } from './model-card-specs'
import { ModelHealthTrack, type ModelPerfBadgeData } from './model-perf-badge'

export interface ModelCardProps {
  model: PricingModel
  /** Opens the in-page details drawer; omit to hide the Details action. */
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
 * Catalog model card. Renders a list item so callers wrap it in a `<ul>`.
 * Every value comes from the catalog or the public perf summary; values the
 * catalog lacks are left out rather than shown as placeholder dashes.
 */
export function ModelCard(props: ModelCardProps) {
  const { t } = useTranslation()
  const { copyToClipboard } = useCopyToClipboard()
  const modelName = props.model.model_name
  const detailsLabel = t('View {{modelName}} details', { modelName })
  const copyLabel = t('Copy {{modelName}} model ID', { modelName })
  const vendorName = props.model.vendor_name
  const modelIconKey = props.model.icon || props.model.vendor_icon
  const modelIcon = modelIconKey ? getLobeIcon(modelIconKey, 22) : null
  const initial = modelName.charAt(0).toUpperCase() || '?'
  const description = props.model.description?.trim()
  const accent = getVendorAccent(vendorName, modelIconKey)
  const perf =
    props.perf && (props.perf.recent_success_rates?.length ?? 0) > 0
      ? props.perf
      : undefined

  return (
    <li
      style={{ '--card-accent': accent } as CSSProperties}
      className={cn(
        'group/card bg-card relative isolate flex flex-col overflow-hidden rounded-2xl p-5 shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.03)] transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-[0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_55%,transparent),0_14px_34px_-16px_color-mix(in_oklab,var(--card-accent)_55%,transparent)] motion-reduce:hover:translate-y-0',
        props.className
      )}
    >
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-[radial-gradient(75%_100%_at_0%_0%,color-mix(in_oklab,var(--card-accent)_22%,transparent),transparent_72%)] opacity-80 transition-opacity duration-300 group-hover/card:opacity-100'
      />
      <div className='flex items-start gap-3'>
        <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--card-accent)_14%,var(--card))] shadow-[inset_0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_30%,transparent)]'>
          {modelIcon || (
            <span className='text-muted-foreground text-sm font-bold'>
              {initial}
            </span>
          )}
        </span>
        <div className='min-w-0 flex-1'>
          <h3 className='truncate text-[15px] leading-6 font-semibold tracking-[-0.01em]'>
            <Link
              to='/pricing/$modelId'
              params={{ modelId: modelName }}
              title={modelName}
              className='text-foreground focus-visible:ring-ring rounded-sm outline-none after:absolute after:inset-0 focus-visible:ring-2'
            >
              {modelName}
            </Link>
          </h3>
          <div className='text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs leading-5'>
            {vendorName ? (
              <>
                <span className='truncate'>{vendorName}</span>
                <span aria-hidden='true' className='opacity-50'>
                  ·
                </span>
              </>
            ) : null}
            <button
              type='button'
              onClick={(event) => {
                event.stopPropagation()
                copyToClipboard(modelName)
              }}
              aria-label={copyLabel}
              title={copyLabel}
              className='hover:text-foreground focus-visible:ring-ring/40 relative z-10 inline-flex min-h-11 shrink-0 items-center gap-1 rounded transition-colors outline-none focus-visible:ring-2 sm:min-h-5'
            >
              <Copy aria-hidden='true' className='size-3' />
              {t('Copy ID')}
            </button>
          </div>
        </div>
        {props.onClick && (
          <button
            type='button'
            onClick={props.onClick}
            aria-label={detailsLabel}
            title={detailsLabel}
            className='text-muted-foreground/70 group-hover/card:text-foreground hover:bg-muted focus-visible:ring-ring/40 relative z-10 -mt-0.5 -mr-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 sm:size-8'
          >
            <ChevronRight
              aria-hidden='true'
              className='size-4 transition-transform group-hover/card:translate-x-0.5'
            />
          </button>
        )}
      </div>

      {description ? (
        <p className='text-muted-foreground mt-3 line-clamp-2 text-[13px] leading-5'>
          {description}
        </p>
      ) : null}

      <ModelCardSpecs
        model={props.model}
        tokenUnit={props.tokenUnit ?? DEFAULT_TOKEN_UNIT}
        priceRate={props.priceRate ?? 1}
        usdExchangeRate={props.usdExchangeRate ?? 1}
        showRechargePrice={props.showRechargePrice ?? false}
        selectedGroup={props.selectedGroup}
      />

      {perf ? (
        <div className='border-border/60 mt-auto flex min-h-9 items-center justify-between gap-4 border-t pt-3.5 text-xs tabular-nums'>
          <div className='text-muted-foreground flex items-center gap-3'>
            <span title={t('Average latency')}>
              {formatLatency(perf.avg_latency_ms)}
            </span>
            <span title={t('Throughput')}>
              {formatThroughput(perf.avg_tps)}
            </span>
          </div>
          <ModelHealthTrack perf={perf} compact />
        </div>
      ) : null}
    </li>
  )
}
