import type { TFunction } from 'i18next'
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
  Clock,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Type,
  Video,
  type LucideIcon,
} from 'lucide-react'
import type * as React from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import type { ParsedTier } from '../lib/billing-expr'
import {
  getDynamicDisplayGroupRatio,
  getDynamicPriceEntries,
  getDynamicPricingSummary,
  type DynamicPriceEntry,
} from '../lib/dynamic-price'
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
  amber: 'bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-300',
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
 * billed when that is unusual and what it generates.
 */
export function ModelCardTags(props: ModelCardSpecsProps) {
  const { t } = useTranslation()
  const dynamicSummary = getDynamicPricingSummary(
    props.model,
    priceOptionsFor(props)
  )
  const modalities = resolveModalities(props.model)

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
  if (tags.length === 0) return null

  return (
    <ul className='flex list-none flex-wrap gap-1.5 p-0'>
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

const MODALITY_ICONS: Record<string, LucideIcon> = {
  text: Type,
  image: ImageIcon,
  audio: AudioLines,
  video: Video,
  file: FileText,
}

function ModalityIcons(props: { modalities?: Modality[] }) {
  const { t } = useTranslation()
  const items = props.modalities?.length ? props.modalities : ['text']
  return (
    <span className='inline-flex items-center gap-1'>
      {items.map((modality) => {
        const Icon = MODALITY_ICONS[modality] ?? FileText
        const label = t(modality.charAt(0).toUpperCase() + modality.slice(1))
        return (
          <span
            key={modality}
            title={label}
            aria-label={label}
            role='img'
            className='text-foreground/80 ring-border inline-flex size-[18px] items-center justify-center rounded-[4px] ring-1 ring-inset'
          >
            <Icon aria-hidden='true' className='size-3' />
          </span>
        )
      })}
    </span>
  )
}

function SpecRow(props: { label: string; children: React.ReactNode }) {
  return (
    <div className='flex min-w-0 items-center gap-1.5'>
      <dt className='text-muted-foreground shrink-0'>{props.label}:</dt>
      <dd className='text-foreground min-w-0 truncate font-medium tabular-nums'>
        {props.children}
      </dd>
    </div>
  )
}

type CardPricing = {
  figures: PriceFigure[]
  unit: string
  figureLabelPrefix: string
  note: { label: string; value: string } | null
}

/** The prices a card leads with, plus the one secondary price worth noting. */
function cardPricing(props: ModelCardSpecsProps, t: TFunction): CardPricing {
  const options = priceOptionsFor(props)
  const dynamicSummary = getDynamicPricingSummary(props.model, options)
  const perUnit = props.tokenUnit === 'K' ? t('/ 1K tokens') : t('/ 1M tokens')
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
  let unit = perUnit
  let note: { label: string; value: string } | null = null
  let figureLabelPrefix = ''

  if (
    dynamicSummary?.isSpecialExpression ||
    (dynamicSummary && !dynamicSummary.tier)
  ) {
    figures = [
      { key: 'dynamic', label: t('Price'), value: t('Dynamic Pricing') },
    ]
    unit = ''
  } else if (dynamicSummary) {
    const peakTiers = findPeakTiers(dynamicSummary.tiers)
    if (peakTiers) {
      const isPrimary = (entry: DynamicPriceEntry) =>
        entry.field === 'inputPrice' || entry.field === 'outputPrice'
      figures = entryFigures(
        getDynamicPriceEntries(peakTiers.offPeak, options).filter(isPrimary)
      )
      figureLabelPrefix = t('Off-peak')
      note = {
        label: t('Peak price'),
        value: getDynamicPriceEntries(peakTiers.peak, options)
          .filter(isPrimary)
          .map((entry) => entry.formatted)
          .join(' / '),
      }
    } else {
      figures = entryFigures(dynamicSummary.primaryEntries)
      if (dynamicSummary.tierCount > 1) {
        note = {
          label: t('Tiers'),
          value: t('{{count}} price tiers, see details', {
            count: dynamicSummary.tierCount,
          }),
        }
      }
    }
  } else if (isTokenBasedModel(props.model)) {
    figures = [
      { key: 'input', label: t('Input'), value: tokenPrice('input') },
      { key: 'output', label: t('Output'), value: tokenPrice('output') },
    ]
    if (props.model.cache_ratio != null) {
      note = { label: t('Cache read'), value: tokenPrice('cache') }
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
    unit = t('/ request')
  }

  return { figures, unit, figureLabelPrefix, note }
}

/**
 * The card's focal row: the prices a buyer compares, set large, with the
 * billing and output badges alongside.
 */
export function ModelCardHeadline(props: ModelCardSpecsProps) {
  const { t } = useTranslation()
  const pricing = cardPricing(props, t)
  return (
    <div className='flex items-end justify-between gap-3'>
      <dl className='flex min-w-0 flex-wrap items-baseline gap-x-5 gap-y-1 tabular-nums'>
        {pricing.figures.map((figure) => (
          <div key={figure.key} className='flex min-w-0 items-baseline gap-1.5'>
            <dd className='text-foreground truncate text-xl leading-7 font-semibold tracking-[-0.02em]'>
              {figure.value}
            </dd>
            <dt className='text-muted-foreground order-last shrink-0 text-xs'>
              {pricing.figureLabelPrefix
                ? `${pricing.figureLabelPrefix} ${figure.label}`
                : figure.label}
            </dt>
          </div>
        ))}
      </dl>
      <ModelCardTags {...props} />
    </div>
  )
}

/**
 * The card's spec sheet: what goes in and out, what else it costs, and how
 * much it holds, as two aligned columns so cards can be scanned row by row.
 */
export function ModelCardSpecGrid(props: ModelCardSpecsProps) {
  const { t } = useTranslation()
  const pricing = cardPricing(props, t)
  const modalities = resolveModalities(props.model)
  const context = formatCatalogTokenCount(props.model.context_length)
  const maxOutput = formatCatalogTokenCount(props.model.max_output_tokens)

  return (
    <dl className='grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] leading-5'>
      <SpecRow label={t('Input types')}>
        <ModalityIcons modalities={modalities.input} />
      </SpecRow>
      <SpecRow label={t('Output types')}>
        <ModalityIcons modalities={modalities.output} />
      </SpecRow>
      <SpecRow label={t('Billing unit')}>
        {pricing.unit ? pricing.unit.replace(/^\/\s*/, '') : '—'}
      </SpecRow>
      {pricing.note ? (
        <SpecRow label={pricing.note.label}>{pricing.note.value}</SpecRow>
      ) : (
        <SpecRow label={t('Cache read')}>—</SpecRow>
      )}
      <SpecRow label={t('Context')}>{context ?? '—'}</SpecRow>
      <SpecRow label={t('Max output')}>{maxOutput ?? '—'}</SpecRow>
    </dl>
  )
}
