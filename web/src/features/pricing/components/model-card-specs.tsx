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
  Clock,
  Eye,
  Image as ImageIcon,
  Layers,
  Video,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import {
  getDynamicDisplayGroupRatio,
  getDynamicPriceEntries,
  getDynamicPricingSummary,
  type DynamicPriceEntry,
} from '../lib/dynamic-price'
import type { ParsedTier } from '../lib/billing-expr'
import {
  formatCatalogTokenCount,
  isTokenBasedModel,
} from '../lib/model-helpers'
import { formatPrice, formatRequestPrice } from '../lib/price'
import type { Modality, PricingModel, PriceType, TokenUnit } from '../types'

export interface ModelCardSpecsProps {
  model: PricingModel
  tokenUnit: TokenUnit
  priceRate: number
  usdExchangeRate: number
  showRechargePrice: boolean
  selectedGroup?: string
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

const OFF_PEAK_LABEL = /idle|off.?peak|night|闲/i
const PEAK_LABEL = /peak|busy|高峰/i

type TagTone = 'amber' | 'violet' | 'sky' | 'rose' | 'neutral'

const TAG_TONES: Record<TagTone, string> = {
  amber:
    'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-300',
  violet:
    'bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-300',
  sky: 'bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-300',
  rose: 'bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-300',
  neutral: 'bg-muted text-muted-foreground ring-border',
}

type CardTag = { key: string; label: string; tone: TagTone; icon?: LucideIcon }

function resolveModalities(model: PricingModel) {
  const fromEndpoint = model.supported_endpoint_types
    ?.map((type) => ENDPOINT_MODALITIES[type])
    .find(Boolean)
  return {
    input: model.input_modalities?.length
      ? model.input_modalities
      : fromEndpoint?.input,
    output: model.output_modalities?.length
      ? model.output_modalities
      : fromEndpoint?.output,
  }
}

/** Peak/off-peak schedules are the one tier shape worth naming on a card. */
function findPeakTiers(tiers: ParsedTier[]) {
  const offPeak = tiers.find((tier) => OFF_PEAK_LABEL.test(tier.label))
  const peak = tiers.find(
    (tier) => tier !== offPeak && PEAK_LABEL.test(tier.label)
  )
  return offPeak && peak ? { offPeak, peak } : null
}

function priceOptionsFor(props: ModelCardSpecsProps) {
  return {
    tokenUnit: props.tokenUnit,
    showRechargePrice: props.showRechargePrice,
    priceRate: props.priceRate,
    usdExchangeRate: props.usdExchangeRate,
    groupRatioMultiplier: getDynamicDisplayGroupRatio(
      props.model,
      props.selectedGroup
    ),
  }
}

/**
 * Short chips that say how a model differs from its neighbours: how it is
 * billed when that is unusual, what it generates, and its context window.
 */
export function ModelCardTags(props: ModelCardSpecsProps) {
  const { t } = useTranslation()
  const dynamicSummary = getDynamicPricingSummary(
    props.model,
    priceOptionsFor(props)
  )
  const modalities = resolveModalities(props.model)
  const contextLength = formatCatalogTokenCount(props.model.context_length)

  const tags: CardTag[] = []
  if (dynamicSummary) {
    const peakTiers = findPeakTiers(dynamicSummary.tiers)
    tags.push(
      peakTiers
        ? {
            key: 'billing',
            label: t('Peak/off-peak pricing'),
            tone: 'amber',
            icon: Clock,
          }
        : {
            key: 'billing',
            label: t('Tiered pricing'),
            tone: 'amber',
            icon: Layers,
          }
    )
  } else if (!isTokenBasedModel(props.model)) {
    tags.push({ key: 'billing', label: t('Per Request'), tone: 'violet' })
  }
  if (modalities.output?.includes('video')) {
    tags.push({
      key: 'output',
      label: t('Video generation'),
      tone: 'rose',
      icon: Video,
    })
  } else if (modalities.output?.includes('image')) {
    tags.push({
      key: 'output',
      label: t('Image generation'),
      tone: 'sky',
      icon: ImageIcon,
    })
  } else if (modalities.input?.includes('image')) {
    tags.push({ key: 'vision', label: t('Vision'), tone: 'sky', icon: Eye })
  }
  if (contextLength) {
    tags.push({
      key: 'context',
      label: t('{{size}} context', { size: contextLength }),
      tone: 'neutral',
    })
  }

  if (tags.length === 0) return null

  return (
    <ul className='mt-3.5 flex list-none flex-wrap gap-1.5 p-0'>
      {tags.map((tag) => {
        const Icon = tag.icon
        return (
          <li
            key={tag.key}
            className={cn(
              'inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11.5px] font-medium ring-1 ring-inset',
              TAG_TONES[tag.tone]
            )}
          >
            {Icon ? <Icon aria-hidden='true' className='size-3' /> : null}
            {tag.label}
          </li>
        )
      })}
    </ul>
  )
}

type PriceFigure = { key: string; label: string; value: string }

/**
 * The card's focal point: the prices a buyer compares, set large, with one
 * unit label for the row and a muted note for anything secondary.
 */
export function ModelCardPrice(props: ModelCardSpecsProps) {
  const { t } = useTranslation()
  const options = priceOptionsFor(props)
  const dynamicSummary = getDynamicPricingSummary(props.model, options)
  const perUnit =
    props.tokenUnit === 'K' ? t('per 1K tokens') : t('per 1M tokens')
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
  const entryFigures = (entries: DynamicPriceEntry[]): PriceFigure[] =>
    entries.map((entry) => ({
      key: entry.key,
      label: t(entry.shortLabel),
      value: entry.formatted,
    }))

  let figures: PriceFigure[] = []
  let unit: string | null = perUnit
  let note: string | null = null
  let figureLabelPrefix = ''

  if (dynamicSummary?.isSpecialExpression || (dynamicSummary && !dynamicSummary.tier)) {
    figures = [{ key: 'dynamic', label: t('Price'), value: t('Dynamic Pricing') }]
    unit = null
  } else if (dynamicSummary) {
    const peakTiers = findPeakTiers(dynamicSummary.tiers)
    if (peakTiers) {
      const isPrimary = (entry: DynamicPriceEntry) =>
        entry.field === 'inputPrice' || entry.field === 'outputPrice'
      const offPeak = getDynamicPriceEntries(peakTiers.offPeak, options).filter(
        isPrimary
      )
      const peak = getDynamicPriceEntries(peakTiers.peak, options).filter(
        isPrimary
      )
      figures = entryFigures(offPeak)
      figureLabelPrefix = t('Off-peak')
      note = t('Peak {{prices}}', {
        prices: peak.map((entry) => entry.formatted).join(' / '),
      })
    } else {
      figures = entryFigures(dynamicSummary.primaryEntries)
      if (dynamicSummary.tierCount > 1) {
        note = t('{{count}} price tiers, see details', {
          count: dynamicSummary.tierCount,
        })
      }
    }
  } else if (isTokenBasedModel(props.model)) {
    const input = tokenPrice('input')
    const output = tokenPrice('output')
    const hasCache = props.model.cache_ratio != null
    if (input === output && !hasCache) {
      figures = [{ key: 'flat', label: t('Flat rate'), value: input }]
    } else {
      figures = [
        { key: 'input', label: t('Input'), value: input },
        { key: 'output', label: t('Output'), value: output },
      ]
      if (hasCache) {
        note = `${t('Cache read')} ${tokenPrice('cache')}`
      }
    }
  } else {
    figures = [
      {
        key: 'request',
        label: t('Per Request'),
        value: formatRequestPrice(
          props.model,
          props.showRechargePrice,
          props.priceRate,
          props.usdExchangeRate,
          props.selectedGroup
        ),
      },
    ]
    unit = null
  }

  return (
    <div className='border-border/70 mt-auto border-t pt-4'>
      <dl className='flex flex-wrap items-end gap-x-7 gap-y-2 tabular-nums'>
        {figures.map((figure) => (
          <div key={figure.key} className='flex min-w-0 flex-col'>
            <dt className='text-muted-foreground text-[11.5px] leading-4'>
              {figureLabelPrefix
                ? `${figureLabelPrefix} · ${figure.label}`
                : figure.label}
            </dt>
            <dd className='text-foreground truncate text-[22px] leading-7 font-semibold tracking-[-0.02em]'>
              {figure.value}
            </dd>
          </div>
        ))}
        {unit ? (
          <div className='text-muted-foreground ms-auto pb-1 text-[11.5px]'>
            {unit}
          </div>
        ) : null}
      </dl>
      {note ? (
        <p className='text-muted-foreground mt-1.5 truncate text-xs tabular-nums'>
          {note}
        </p>
      ) : null}
    </div>
  )
}
