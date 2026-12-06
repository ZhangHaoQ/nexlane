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
import { useTranslation } from 'react-i18next'

import { getDynamicPricingSummary } from '../lib/dynamic-price'
import { isTokenBasedModel } from '../lib/model-helpers'
import { formatFixedPrice, formatGroupPrice } from '../lib/price'
import type { PriceType, PricingModel, TokenUnit } from '../types'
import { ModelDetailsSubheading } from './model-details-section'

const BASE_GROUP_KEY = '_base'
const BASE_GROUP_RATIO_MAP = { [BASE_GROUP_KEY]: 1 }

type PriceRow = { key: string; label: string; value: React.ReactNode }

function PriceTiles(props: {
  primary: PriceRow[]
  secondary: PriceRow[]
  unitLabel?: string
}) {
  const unit = props.unitLabel ? (
    <span className='text-muted-foreground/60 ml-1 text-xs font-normal'>
      / {props.unitLabel}
    </span>
  ) : null

  const totalTiles = props.primary.length + props.secondary.length
  const gridColsClass =
    totalTiles <= 1
      ? 'grid-cols-1'
      : totalTiles === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : totalTiles === 3
          ? 'grid-cols-2 @2xl/details:grid-cols-3'
          : 'grid-cols-2 @2xl/details:grid-cols-4'

  return (
    <div className={`grid gap-2.5 ${gridColsClass}`}>
      {props.primary.map((row) => (
        <div key={row.key} className='bg-muted/50 rounded-xl px-4 py-3.5'>
          <div className='text-muted-foreground text-xs'>{row.label}</div>
          <div className='text-foreground mt-1 text-2xl font-semibold tracking-[-0.02em] tabular-nums'>
            {row.value}
            {unit}
          </div>
        </div>
      ))}
      {props.secondary.map((row) => (
        <div
          key={row.key}
          className='rounded-xl px-4 py-3.5 shadow-[inset_0_0_0_0.5px_var(--border)]'
        >
          <div className='text-muted-foreground text-xs'>{row.label}</div>
          <div className='text-foreground/85 mt-1 text-lg font-medium tracking-[-0.01em] tabular-nums'>
            {row.value}
            {unit}
          </div>
        </div>
      ))}
    </div>
  )
}

export function ModelDetailsBasePrice(props: {
  model: PricingModel
  priceRate: number
  usdExchangeRate: number
  tokenUnit: TokenUnit
  showRechargePrice: boolean
}) {
  const { t } = useTranslation()
  const isTokenBased = isTokenBasedModel(props.model)
  const tokenUnitLabel = props.tokenUnit === 'K' ? '1K' : '1M'
  const dynamicSummary = getDynamicPricingSummary(props.model, {
    tokenUnit: props.tokenUnit,
    showRechargePrice: props.showRechargePrice,
    priceRate: props.priceRate,
    usdExchangeRate: props.usdExchangeRate,
    groupRatioMultiplier: 1,
  })

  if (dynamicSummary?.isSpecialExpression) {
    return (
      <div>
        <ModelDetailsSubheading>{t('Base Price')}</ModelDetailsSubheading>
        <div className='rounded-lg border border-amber-200/70 bg-amber-50/70 p-3 dark:border-amber-500/20 dark:bg-amber-500/10'>
          <div className='text-sm font-medium text-amber-800 dark:text-amber-200'>
            {t('Special billing expression')}
          </div>
          <p className='text-muted-foreground mt-1 text-xs'>
            {t('Unable to parse structured pricing')}
          </p>
          <div className='mt-3'>
            <div className='text-muted-foreground mb-1 text-[10px] font-medium tracking-wider uppercase'>
              {t('Raw expression')}
            </div>
            <code className='text-muted-foreground bg-background/80 block max-h-28 overflow-auto rounded-md border px-2 py-1.5 font-mono text-xs break-all'>
              {dynamicSummary.rawExpression}
            </code>
          </div>
        </div>
      </div>
    )
  }

  if (dynamicSummary) {
    const toRow = (entry: (typeof dynamicSummary.primaryEntries)[number]) => ({
      key: entry.key,
      label: t(entry.shortLabel),
      value: entry.formatted,
    })

    return (
      <div>
        <ModelDetailsSubheading>{t('Base Price')}</ModelDetailsSubheading>
        {dynamicSummary.primaryEntries.length > 0 ||
        dynamicSummary.secondaryEntries.length > 0 ? (
          <PriceTiles
            primary={dynamicSummary.primaryEntries.map(toRow)}
            secondary={dynamicSummary.secondaryEntries.map(toRow)}
            unitLabel={tokenUnitLabel}
          />
        ) : (
          <p className='text-muted-foreground text-sm'>
            {t('Dynamic Pricing')}
          </p>
        )}
      </div>
    )
  }

  if (!isTokenBased) {
    return (
      <div>
        <ModelDetailsSubheading>{t('Base Price')}</ModelDetailsSubheading>
        <PriceTiles
          primary={[
            {
              key: 'request',
              label: t('Per request'),
              value: formatFixedPrice(
                props.model,
                BASE_GROUP_KEY,
                props.showRechargePrice,
                props.priceRate,
                props.usdExchangeRate,
                BASE_GROUP_RATIO_MAP
              ),
            },
          ]}
          secondary={[]}
        />
      </div>
    )
  }

  const formatBasePrice = (type: PriceType) =>
    formatGroupPrice(
      props.model,
      BASE_GROUP_KEY,
      type,
      props.tokenUnit,
      props.showRechargePrice,
      props.priceRate,
      props.usdExchangeRate,
      BASE_GROUP_RATIO_MAP
    )
  const secondaryPriceTypes: {
    label: string
    type: PriceType
    available: boolean
  }[] = [
    {
      label: t('Cached input'),
      type: 'cache',
      available: props.model.cache_ratio != null,
    },
    {
      label: t('Cache write'),
      type: 'create_cache',
      available: props.model.create_cache_ratio != null,
    },
    {
      label: t('Image input'),
      type: 'image',
      available: props.model.image_ratio != null,
    },
    {
      label: t('Audio input'),
      type: 'audio_input',
      available: props.model.audio_ratio != null,
    },
    {
      label: t('Audio output'),
      type: 'audio_output',
      available:
        props.model.audio_ratio != null &&
        props.model.audio_completion_ratio != null,
    },
  ]

  return (
    <div>
      <ModelDetailsSubheading>{t('Base Price')}</ModelDetailsSubheading>
      <PriceTiles
        primary={[
          { key: 'input', label: t('Input'), value: formatBasePrice('input') },
          {
            key: 'output',
            label: t('Output'),
            value: formatBasePrice('output'),
          },
        ]}
        secondary={secondaryPriceTypes
          .filter((item) => item.available)
          .map((item) => ({
            key: item.type,
            label: item.label,
            value: formatBasePrice(item.type),
          }))}
        unitLabel={tokenUnitLabel}
      />
    </div>
  )
}
