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
  Box,
  Image as ImageIcon,
  ListOrdered,
  PlaySquare,
  Type,
  Waypoints,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { FILTER_ALL } from '../constants'
import type { PricingModel } from '../types'
import {
  CATALOG_CATEGORIES,
  getCategoryLabel,
  isFreeModel,
  isInCatalogCategory,
  type CatalogCategory,
  type CatalogFacets,
} from './catalog-facets'

export interface CatalogTypeTabsProps {
  models: PricingModel[]
  facets: CatalogFacets
  onFacetsChange: (facets: CatalogFacets) => void
}

const CATEGORY_ICONS: Record<CatalogCategory, LucideIcon> = {
  text: Type,
  image: ImageIcon,
  audio: AudioLines,
  video: PlaySquare,
  embedding: Waypoints,
  rerank: ListOrdered,
}

const tabClassName =
  'focus-visible:ring-ring/40 inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-0.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 disabled:cursor-default sm:min-h-12'

/**
 * Category tabs with icons and counts, plus an optional price tab that only
 * appears when the catalog actually lists free models. Categories the
 * catalog has no models for stay visible but disabled.
 */
export function CatalogTypeTabs(props: CatalogTypeTabsProps) {
  const { t } = useTranslation()
  const freeCount = props.models.filter(isFreeModel).length
  const tabs = [
    {
      value: FILTER_ALL as string,
      label: t('All'),
      icon: Box,
      count: props.models.length,
    },
    ...CATALOG_CATEGORIES.map((category) => ({
      value: category as string,
      label: getCategoryLabel(t, category),
      icon: CATEGORY_ICONS[category],
      count: props.models.filter((model) =>
        isInCatalogCategory(model, category)
      ).length,
    })),
  ]

  return (
    <div className='border-border/70 flex items-end justify-between gap-6 border-b'>
      <div
        role='group'
        aria-label={t('Model type')}
        className='no-scrollbar -mb-px flex min-w-0 gap-7 overflow-x-auto'
      >
        {tabs.map((tab) => {
          const active = props.facets.category === tab.value
          const empty = tab.count === 0 && tab.value !== FILTER_ALL
          return (
            <button
              key={tab.value}
              type='button'
              aria-pressed={active}
              disabled={empty}
              onClick={() =>
                props.onFacetsChange({ ...props.facets, category: tab.value })
              }
              className={cn(
                tabClassName,
                active
                  ? 'border-foreground text-foreground font-semibold'
                  : 'text-muted-foreground border-transparent',
                !active && !empty && 'hover:text-foreground',
                empty && 'text-muted-foreground/50'
              )}
            >
              <tab.icon aria-hidden='true' className='size-4' />
              {tab.label}
              {empty ? null : (
                <span className='text-muted-foreground font-normal tabular-nums'>
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {freeCount > 0 && (
        <div
          role='group'
          aria-label={t('Price')}
          className='-mb-px flex shrink-0 gap-4'
        >
          {[
            { free: false, label: t('All prices') },
            { free: true, label: t('Free') },
          ].map((tab) => {
            const active = props.facets.freeOnly === tab.free
            return (
              <button
                key={tab.label}
                type='button'
                aria-pressed={active}
                onClick={() =>
                  props.onFacetsChange({ ...props.facets, freeOnly: tab.free })
                }
                className={cn(
                  tabClassName,
                  active
                    ? 'border-brand-amber text-foreground'
                    : 'text-muted-foreground hover:text-foreground border-transparent'
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
