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
import { RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

import { ENDPOINT_TYPES, FILTER_ALL, QUOTA_TYPES } from '../constants'
import { isDynamicPricingModel } from '../lib/dynamic-price'
import { parseTags } from '../lib/filters'
import type { PricingModel, PricingVendor } from '../types'
import {
  CONTEXT_PRESETS,
  collectEndpointTypes,
  collectInputModalities,
  getEndpointProtocolLabel,
  getModalityLabel,
  type CatalogFacets,
} from './catalog-facets'
import { FilterGroup, type FilterOption } from './filter-group'

const DYNAMIC_BILLING = 'dynamic'
const VISIBLE_PROVIDERS = 4
const VISIBLE_TAGS = 8

export interface PricingSidebarProps {
  quotaTypeFilter: string
  endpointTypeFilter: string
  vendorFilter: string
  tagFilter: string
  onQuotaTypeChange: (value: string) => void
  onEndpointTypeChange: (value: string) => void
  onVendorChange: (value: string) => void
  onTagChange: (value: string) => void
  facets: CatalogFacets
  onFacetsChange: (facets: CatalogFacets) => void
  vendors: PricingVendor[]
  tags: string[]
  models: PricingModel[]
  hasActiveFilters: boolean
  onClearFilters: () => void
  className?: string
}

function countBy(
  models: PricingModel[],
  predicate: (model: PricingModel) => boolean
): number {
  return models.reduce((count, model) => count + (predicate(model) ? 1 : 0), 0)
}

export function PricingSidebar(props: PricingSidebarProps) {
  const { t } = useTranslation()
  const total = props.models.length
  const modalities = collectInputModalities(props.models)
  const hasContextData = props.models.some(
    (model) => (model.context_length ?? 0) > 0
  )
  const dynamicCount = countBy(props.models, isDynamicPricingModel)

  const modalityOptions: FilterOption[] = [
    { value: FILTER_ALL, label: t('All'), count: total },
    ...modalities.map((modality) => ({
      value: modality,
      label: getModalityLabel(t, modality),
      count: countBy(
        props.models,
        (model) => model.input_modalities?.includes(modality) ?? false
      ),
    })),
  ]

  const contextOptions: FilterOption[] = [
    { value: '0', label: t('Any') },
    ...CONTEXT_PRESETS.map((preset) => ({
      value: String(preset.value),
      label: preset.label,
    })),
  ]

  const vendorOptions: FilterOption[] = [
    { value: FILTER_ALL, label: t('All providers'), count: total },
    ...props.vendors
      .map((vendor) => ({
        value: vendor.name,
        label: vendor.name,
        count: countBy(
          props.models,
          (model) => model.vendor_name === vendor.name
        ),
        icon: vendor.icon ? getLobeIcon(vendor.icon, 14) : undefined,
      }))
      .filter((vendor) => vendor.count > 0)
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
  ]

  const endpointOptions: FilterOption[] = [
    { value: ENDPOINT_TYPES.ALL, label: t('All'), count: total },
    ...collectEndpointTypes(props.models).map((value) => ({
      value,
      label: getEndpointProtocolLabel(t, value),
      count: countBy(
        props.models,
        (model) => model.supported_endpoint_types?.includes(value) ?? false
      ),
    })),
  ]

  const billingOptions: FilterOption[] = [
    { value: QUOTA_TYPES.ALL, label: t('All'), count: total },
    {
      value: QUOTA_TYPES.TOKEN,
      label: t('Per token'),
      count: countBy(props.models, (model) => model.quota_type === 0),
    },
    {
      value: QUOTA_TYPES.REQUEST,
      label: t('Per Request'),
      count: countBy(props.models, (model) => model.quota_type === 1),
    },
  ].filter((option) => option.value === QUOTA_TYPES.ALL || option.count > 0)
  if (dynamicCount > 0) {
    billingOptions.push({
      value: DYNAMIC_BILLING,
      label: t('Dynamic Pricing'),
      count: dynamicCount,
    })
  }

  const tagOptions: FilterOption[] = [
    { value: FILTER_ALL, label: t('All Tags'), count: total },
    ...props.tags.map((tag) => ({
      value: tag,
      label: tag,
      count: countBy(props.models, (model) =>
        parseTags(model.tags)
          .map((item) => item.toLowerCase())
          .includes(tag.toLowerCase())
      ),
    })),
  ]

  const handleBillingChange = (value: string) => {
    if (value === DYNAMIC_BILLING) {
      props.onQuotaTypeChange(QUOTA_TYPES.ALL)
      props.onFacetsChange({ ...props.facets, dynamicOnly: true })
      return
    }
    if (props.facets.dynamicOnly) {
      props.onFacetsChange({ ...props.facets, dynamicOnly: false })
    }
    props.onQuotaTypeChange(value)
  }

  return (
    <aside
      aria-label={t('Filter')}
      className={cn('flex flex-col', props.className)}
    >
      <div className='border-border/60 flex min-h-10 items-center justify-between gap-2 border-b pb-2'>
        <h2 className='text-foreground text-sm font-semibold'>{t('Filter')}</h2>
        {props.hasActiveFilters ? (
          <button
            type='button'
            onClick={props.onClearFilters}
            className='text-muted-foreground hover:text-foreground focus-visible:ring-ring/40 inline-flex min-h-11 items-center gap-1.5 rounded-md px-1.5 text-xs transition-colors outline-none focus-visible:ring-2 sm:min-h-7'
          >
            <RotateCcw aria-hidden='true' className='size-3.5' />
            {t('Reset')}
          </button>
        ) : null}
      </div>

      {modalities.length > 0 && (
        <FilterGroup
          title={t('Input modalities')}
          value={props.facets.inputModality}
          options={modalityOptions}
          onChange={(value) =>
            props.onFacetsChange({ ...props.facets, inputModality: value })
          }
        />
      )}
      {hasContextData && (
        <FilterGroup
          title={t('Context length')}
          layout='chips'
          value={String(props.facets.minContext)}
          options={contextOptions}
          onChange={(value) =>
            props.onFacetsChange({ ...props.facets, minContext: Number(value) })
          }
        />
      )}
      <FilterGroup
        title={t('Provider')}
        value={props.vendorFilter}
        options={vendorOptions}
        onChange={props.onVendorChange}
        visibleCount={VISIBLE_PROVIDERS + 1}
      />
      <FilterGroup
        title={t('Endpoint / protocol')}
        value={props.endpointTypeFilter}
        options={endpointOptions}
        onChange={props.onEndpointTypeChange}
      />
      <FilterGroup
        title={t('Billing')}
        value={
          props.facets.dynamicOnly ? DYNAMIC_BILLING : props.quotaTypeFilter
        }
        options={billingOptions}
        onChange={handleBillingChange}
      />
      {props.tags.length > 0 && (
        <FilterGroup
          title={t('Model Tags')}
          value={props.tagFilter}
          options={tagOptions}
          onChange={props.onTagChange}
          visibleCount={VISIBLE_TAGS + 1}
        />
      )}
    </aside>
  )
}
