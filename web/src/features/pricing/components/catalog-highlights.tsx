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
import { ArrowUpRight, Layers, PiggyBank } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

import { isDynamicPricingModel } from '../lib/dynamic-price'
import { getModelDisplayName } from '../lib/model-display-name'
import { isTokenBasedModel } from '../lib/model-helpers'
import { formatPrice } from '../lib/price'
import { getVendorAccent } from '../lib/vendor-accent'
import type { PricingModel, PricingVendor, TokenUnit } from '../types'

const MAX_VENDOR_ICONS = 6

const tileClassName =
  'bg-card relative isolate flex min-h-0 flex-col overflow-hidden rounded-2xl p-4 shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]'

export interface CatalogHighlightsProps {
  models: PricingModel[]
  vendors: PricingVendor[]
  tokenUnit: TokenUnit
  showRechargePrice: boolean
  priceRate: number
  usdExchangeRate: number
  onVendorSelect: (vendorName: string) => void
  className?: string
}

/**
 * Two compact tiles beside the featured carousel: the lowest input price in
 * the catalog and the providers it covers. Both are computed from the live
 * catalog, so they never advertise a model that is not served.
 */
export function CatalogHighlights(props: CatalogHighlightsProps) {
  const { t } = useTranslation()

  const cheapest = props.models
    .filter(
      (model) => isTokenBasedModel(model) && !isDynamicPricingModel(model)
    )
    .reduce<PricingModel | undefined>(
      (best, model) =>
        !best || model.model_ratio < best.model_ratio ? model : best,
      undefined
    )

  const vendorCounts = new Map<string, number>()
  for (const model of props.models) {
    if (!model.vendor_name) continue
    vendorCounts.set(
      model.vendor_name,
      (vendorCounts.get(model.vendor_name) ?? 0) + 1
    )
  }
  const vendors = props.vendors
    .filter((vendor) => vendorCounts.has(vendor.name))
    .sort(
      (a, b) =>
        (vendorCounts.get(b.name) ?? 0) - (vendorCounts.get(a.name) ?? 0)
    )

  if (!cheapest && vendors.length === 0) return null

  const unitLabel = props.tokenUnit === 'K' ? '/1K' : '/1M'
  const cheapestAccent = cheapest
    ? getVendorAccent(
        cheapest.vendor_name,
        cheapest.icon || cheapest.vendor_icon
      )
    : undefined

  return (
    <div className={cn('grid auto-rows-fr gap-3', props.className)}>
      {cheapest ? (
        <Link
          to='/pricing/$modelId'
          params={{ modelId: cheapest.model_name }}
          style={{ '--card-accent': cheapestAccent } as CSSProperties}
          className={cn(
            tileClassName,
            'group focus-visible:ring-ring/40 outline-none transition-shadow hover:shadow-[0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_55%,transparent),0_12px_28px_-16px_color-mix(in_oklab,var(--card-accent)_55%,transparent)] focus-visible:ring-2'
          )}
        >
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_120%_at_100%_0%,color-mix(in_oklab,#10b981_16%,transparent),transparent_70%)]'
          />
          <div className='flex items-center justify-between gap-2'>
            <span className='inline-flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400'>
              <PiggyBank aria-hidden='true' className='size-3.5' />
              {t('Lowest input price')}
            </span>
            <ArrowUpRight
              aria-hidden='true'
              className='text-muted-foreground group-hover:text-foreground size-4 transition-[color,transform] group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
            />
          </div>
          <p className='mt-auto text-2xl leading-8 font-semibold tracking-[-0.02em] tabular-nums'>
            {formatPrice(
              cheapest,
              'input',
              props.tokenUnit,
              props.showRechargePrice,
              props.priceRate,
              props.usdExchangeRate
            )}
            <span className='text-muted-foreground ms-1 text-xs font-normal'>
              {unitLabel}
            </span>
          </p>
          <p className='text-muted-foreground truncate text-xs'>
            {getModelDisplayName(cheapest.model_name)}
          </p>
        </Link>
      ) : null}

      {vendors.length > 0 ? (
        <div className={tileClassName}>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_120%_at_100%_0%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_70%)]'
          />
          <span className='text-primary inline-flex items-center gap-1.5 text-[11.5px] font-medium'>
            <Layers aria-hidden='true' className='size-3.5' />
            {vendors.length === 1
              ? t('1 provider')
              : t('{{count}} providers', { count: vendors.length })}
          </span>
          <div className='mt-auto flex items-center gap-1.5 pt-2'>
            {vendors.slice(0, MAX_VENDOR_ICONS).map((vendor) => (
              <button
                key={vendor.name}
                type='button'
                onClick={() => props.onVendorSelect(vendor.name)}
                title={vendor.name}
                aria-label={t('Show {{vendor}} models', {
                  vendor: vendor.name,
                })}
                style={
                  {
                    '--card-accent': getVendorAccent(vendor.name, vendor.icon),
                  } as CSSProperties
                }
                className='focus-visible:ring-ring/40 flex size-11 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--card-accent)_14%,var(--card))] shadow-[inset_0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_30%,transparent)] transition-transform outline-none hover:-translate-y-0.5 focus-visible:ring-2 sm:size-9'
              >
                {vendor.icon ? (
                  getLobeIcon(vendor.icon, 18)
                ) : (
                  <span className='text-xs font-bold'>
                    {vendor.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </button>
            ))}
            {vendors.length > MAX_VENDOR_ICONS ? (
              <span className='text-muted-foreground text-xs'>
                +{vendors.length - MAX_VENDOR_ICONS}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
