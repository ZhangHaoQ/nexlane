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
import {
  AudioLines,
  FileText,
  Image as ImageIcon,
  Type,
  Video,
  type LucideIcon,
} from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import {
  getDynamicDisplayGroupRatio,
  getDynamicPricingSummary,
} from '../lib/dynamic-price'
import {
  formatCatalogTokenCount,
  isTokenBasedModel,
} from '../lib/model-helpers'
import { formatPrice, formatRequestPrice } from '../lib/price'
import type { Modality, PricingModel, PriceType, TokenUnit } from '../types'
import { getModalityLabel } from './catalog-facets'

export interface ModelCardSpecsProps {
  model: PricingModel
  tokenUnit: TokenUnit
  priceRate: number
  usdExchangeRate: number
  showRechargePrice: boolean
  selectedGroup?: string
}

type SpecCell = { key: string; label: string; value: ReactNode }

const valueClassName = 'text-foreground font-semibold tabular-nums'

/** Cells priced per call or by expression, which carry no token unit. */
const UNITLESS_CELLS = new Set(['request', 'expression', 'dynamic'])

const MODALITY_COLORS: Record<Modality, string> = {
  text: '#38bdf8',
  image: '#f472b6',
  audio: '#f59e0b',
  video: '#a78bfa',
  file: '#94a3b8',
}

const MODALITY_ICONS: Record<Modality, LucideIcon> = {
  text: Type,
  image: ImageIcon,
  audio: AudioLines,
  video: Video,
  file: FileText,
}

/**
 * Two-column "label: value" spec list for a catalog card: modalities, prices
 * (all from lib/price and lib/dynamic-price), then backend-provided limits.
 * Rows keep their place across cards; values the catalog lacks show a dash.
 */
export function ModelCardSpecs(props: ModelCardSpecsProps) {
  const { t } = useTranslation()
  const unitSuffix = props.tokenUnit === 'K' ? '/1K' : '/1M'
  const contextLength = formatCatalogTokenCount(props.model.context_length)
  const maxOutput = formatCatalogTokenCount(props.model.max_output_tokens)
  const dynamicSummary = getDynamicPricingSummary(props.model, {
    tokenUnit: props.tokenUnit,
    showRechargePrice: props.showRechargePrice,
    priceRate: props.priceRate,
    usdExchangeRate: props.usdExchangeRate,
    groupRatioMultiplier: getDynamicDisplayGroupRatio(
      props.model,
      props.selectedGroup
    ),
  })
  const tokenPrice = (type: PriceType) =>
    formatPrice(
      props.model,
      type,
      props.tokenUnit,
      props.showRechargePrice,
      props.priceRate,
      props.usdExchangeRate,
      props.selectedGroup
    )

  const cells: SpecCell[] = []
  if (dynamicSummary?.isSpecialExpression) {
    cells.push({
      key: 'expression',
      label: t('Special billing expression'),
      value: (
        <code className='text-muted-foreground line-clamp-1 font-mono text-[11px] break-all'>
          {dynamicSummary.rawExpression}
        </code>
      ),
    })
  } else if (dynamicSummary && dynamicSummary.primaryEntries.length > 0) {
    for (const entry of dynamicSummary.primaryEntries) {
      cells.push({
        key: entry.key,
        label: t(entry.shortLabel),
        value: <span className={valueClassName}>{entry.formatted}</span>,
      })
    }
  } else if (dynamicSummary) {
    cells.push({
      key: 'dynamic',
      label: t('Price'),
      value: <span className='text-sm'>{t('Dynamic Pricing')}</span>,
    })
  } else if (isTokenBasedModel(props.model)) {
    cells.push(
      {
        key: 'input',
        label: t('Input'),
        value: <span className={valueClassName}>{tokenPrice('input')}</span>,
      },
      {
        key: 'output',
        label: t('Output'),
        value: <span className={valueClassName}>{tokenPrice('output')}</span>,
      }
    )
    if (props.model.cache_ratio != null) {
      cells.push({
        key: 'cache',
        label: t('Cache read'),
        value: <span className={valueClassName}>{tokenPrice('cache')}</span>,
      })
    }
  } else {
    cells.push({
      key: 'request',
      label: t('Per Request'),
      value: (
        <span className={valueClassName}>
          {formatRequestPrice(
            props.model,
            props.showRechargePrice,
            props.priceRate,
            props.usdExchangeRate,
            props.selectedGroup
          )}
        </span>
      ),
    })
  }
  const tags: { key: string; content: ReactNode }[] = []
  if (contextLength) {
    tags.push({
      key: 'context',
      content: `${t('Context')} ${contextLength}`,
    })
  }
  if (maxOutput) {
    tags.push({
      key: 'max-output',
      content: `${t('Max output')} ${maxOutput}`,
    })
  }
  const modalities = [
    ...new Set([
      ...(props.model.output_modalities ?? []),
      ...(props.model.input_modalities ?? []),
    ]),
  ]
  return (
    <div className='mt-4 flex flex-col gap-3.5'>
      <dl className='flex flex-wrap items-end gap-x-6 gap-y-2'>
        {cells.map((cell) => (
          <div key={cell.key} className='flex min-w-0 flex-col'>
            <dt className='text-muted-foreground truncate text-[11.5px]'>
              {cell.label}
              {UNITLESS_CELLS.has(cell.key) ? null : (
                <span className='opacity-60'> {unitSuffix}</span>
              )}
            </dt>
            <dd className='min-w-0 truncate text-xl leading-7 tracking-[-0.02em]'>
              {cell.value}
            </dd>
          </div>
        ))}
      </dl>
      {modalities.length > 0 || tags.length > 0 ? (
        <ul className='flex flex-wrap gap-1.5'>
          {modalities.map((modality) => {
            const Icon = MODALITY_ICONS[modality]
            return (
              <li
                key={modality}
                style={{ '--chip': MODALITY_COLORS[modality] } as CSSProperties}
                className='inline-flex h-6 items-center gap-1 rounded-md bg-[color-mix(in_oklab,var(--chip)_13%,transparent)] px-2 text-[11.5px] font-medium text-[color-mix(in_oklab,var(--chip)_72%,var(--foreground))]'
              >
                {Icon ? <Icon aria-hidden='true' className='size-3' /> : null}
                {getModalityLabel(t, modality)}
              </li>
            )
          })}
          {tags.map((tag) => (
            <li
              key={tag.key}
              className='text-muted-foreground inline-flex h-6 items-center rounded-md px-2 text-[11.5px] tabular-nums shadow-[0_0_0_0.5px_var(--border)]'
            >
              {tag.content}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
