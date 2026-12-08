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
import { ArrowUpRight, Boxes, Layers } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

import { ENDPOINT_TYPES } from '../constants'
import { getVendorAccent } from '../lib/vendor-accent'
import type { PricingModel, PricingVendor } from '../types'

const MAX_VENDOR_ICONS = 6

const tileClassName =
  'bg-card relative isolate flex min-h-0 flex-col overflow-hidden rounded-2xl p-4 shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]'

/**
 * Model kinds shown on the catalog tile. Each maps to exactly one endpoint
 * filter, so a chip's count always matches the list it opens.
 */
const MODEL_KINDS = [
  { endpointType: ENDPOINT_TYPES.OPENAI, label: 'Chat' },
  { endpointType: ENDPOINT_TYPES.IMAGE_GENERATION, label: 'Image' },
  { endpointType: ENDPOINT_TYPES.OPENAI_VIDEO, label: 'Video' },
  { endpointType: ENDPOINT_TYPES.EMBEDDINGS, label: 'Embeddings' },
  { endpointType: ENDPOINT_TYPES.JINA_RERANK, label: 'Rerank' },
] as const

export interface CatalogHighlightsProps {
  models: PricingModel[]
  vendors: PricingVendor[]
  onVendorSelect: (vendorName: string) => void
  onEndpointTypeSelect: (endpointType: string) => void
  className?: string
}

/**
 * Two compact tiles beside the featured carousel: what kinds of models the
 * catalog serves and the providers it covers. Both are computed from the live
 * catalog, so they never advertise a model that is not served.
 */
export function CatalogHighlights(props: CatalogHighlightsProps) {
  const { t } = useTranslation()

  const kinds = MODEL_KINDS.map((kind) => ({
    ...kind,
    count: props.models.filter((model) =>
      model.supported_endpoint_types?.includes(kind.endpointType)
    ).length,
  })).filter((kind) => kind.count > 0)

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

  if (props.models.length === 0) return null

  return (
    <div className={cn('grid auto-rows-fr gap-3', props.className)}>
      <div className={tileClassName}>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_120%_at_100%_0%,color-mix(in_oklab,#10b981_16%,transparent),transparent_70%)]'
        />
        <a
          href='#model-catalog'
          className='group focus-visible:ring-ring/40 flex items-center justify-between gap-2 rounded-md outline-none focus-visible:ring-2'
        >
          <span className='inline-flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400'>
            <Boxes aria-hidden='true' className='size-3.5' />
            {t('{{count}} models', { count: props.models.length })}
          </span>
          <ArrowUpRight
            aria-hidden='true'
            className='text-muted-foreground group-hover:text-foreground size-4 transition-[color,transform] group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
          />
        </a>
        {kinds.length > 0 ? (
          <div className='mt-auto flex flex-wrap gap-1.5 pt-2'>
            {kinds.map((kind) => (
              <button
                key={kind.endpointType}
                type='button'
                onClick={() => props.onEndpointTypeSelect(kind.endpointType)}
                aria-label={t('Show {{type}} models', { type: t(kind.label) })}
                className='bg-muted/60 hover:bg-muted focus-visible:ring-ring/40 inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs outline-none transition-colors focus-visible:ring-2'
              >
                {t(kind.label)}
                <span className='text-muted-foreground tabular-nums'>
                  {kind.count}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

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
