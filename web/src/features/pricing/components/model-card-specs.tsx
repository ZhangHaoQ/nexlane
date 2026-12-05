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
import type { ReactNode } from 'react'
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

/** Cells that are not per-token prices, so they carry no token unit. */
const UNITLESS_CELLS = new Set([
  'input-modalities',
  'output-modalities',
  'request',
  'expression',
  'dynamic',
  'context',
  'max-output',
])

const MODALITY_ICONS: Record<Modality, LucideIcon> = {
  text: Type,
  image: ImageIcon,
  audio: AudioLines,
  video: Video,
  file: FileText,
}

/**
 * Generation endpoints fix what a model produces, so they stand in for
 * modality metadata the admin has not filled in.
 */
const ENDPOINT_MODALITIES: Record<
  string,
  { input: Modality[]; output: Modality[] }
> = {
  'openai-video': { input: ['text'], output: ['video'] },
  'image-generation': { input: ['text'], output: ['image'] },
}

/**
 * Two-column "label: value" spec list for a catalog card: modalities, prices
 * (all from lib/price and lib/dynamic-price), then backend-provided limits.
 * A row pair only renders when the catalog has at least one of its values.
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
  const modalityIcons = (modalities?: Modality[]) =>
    modalities && modalities.length > 0 ? (
      <span className='flex items-center gap-1'>
        {modalities.map((modality) => {
          const Icon = MODALITY_ICONS[modality]
          const label = getModalityLabel(t, modality)
          return Icon ? (
            <Icon
              key={modality}
              role='img'
              aria-label={label}
              className='size-4'
            >
              <title>{label}</title>
            </Icon>
          ) : null
        })}
      </span>
    ) : (
      '-'
    )

  const endpointModalities = props.model.supported_endpoint_types
    ?.map((type) => ENDPOINT_MODALITIES[type])
    .find(Boolean)
  const inputModalities = props.model.input_modalities?.length
    ? props.model.input_modalities
    : endpointModalities?.input
  const outputModalities = props.model.output_modalities?.length
    ? props.model.output_modalities
    : endpointModalities?.output

  const cells: SpecCell[] = []
  if (inputModalities || outputModalities) {
    cells.push(
      {
        key: 'input-modalities',
        label: t('Input type'),
        value: modalityIcons(inputModalities),
      },
      {
        key: 'output-modalities',
        label: t('Output type'),
        value: modalityIcons(outputModalities),
      }
    )
  }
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
        value: entry.formatted,
      })
    }
  } else if (dynamicSummary) {
    cells.push({
      key: 'dynamic',
      label: t('Price'),
      value: t('Dynamic Pricing'),
    })
  } else if (isTokenBasedModel(props.model)) {
    cells.push(
      { key: 'input', label: t('Input'), value: tokenPrice('input') },
      { key: 'output', label: t('Output'), value: tokenPrice('output') }
    )
    if (props.model.cache_ratio != null) {
      cells.push({
        key: 'cache',
        label: t('Cache read'),
        value: tokenPrice('cache'),
      })
    }
  } else {
    cells.push({
      key: 'request',
      label: t('Per Request'),
      value: formatRequestPrice(
        props.model,
        props.showRechargePrice,
        props.priceRate,
        props.usdExchangeRate,
        props.selectedGroup
      ),
    })
  }
  if (cells.length % 2 === 1) {
    cells.push({ key: 'spacer', label: '', value: null })
  }
  if (contextLength || maxOutput) {
    cells.push(
      { key: 'context', label: t('Context'), value: contextLength ?? '-' },
      { key: 'max-output', label: t('Max output'), value: maxOutput ?? '-' }
    )
  }

  return (
    <dl className='mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px] leading-5'>
      {cells.map((cell) =>
        cell.key === 'spacer' ? (
          <div key={cell.key} aria-hidden='true' />
        ) : (
          <div key={cell.key} className='flex min-w-0 items-center gap-1.5'>
            <dt className='text-muted-foreground shrink-0'>{cell.label}:</dt>
            <dd className='text-foreground min-w-0 truncate font-medium tabular-nums'>
              {cell.value}
              {UNITLESS_CELLS.has(cell.key) ? null : (
                <span className='text-muted-foreground font-normal'>
                  {unitSuffix}
                </span>
              )}
            </dd>
          </div>
        )
      )}
    </dl>
  )
}
