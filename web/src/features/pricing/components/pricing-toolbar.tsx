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
import { ArrowUpDown, Check, Filter, LayoutGrid, List } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  sideDrawerContentClassName,
  sideDrawerFormClassName,
  sideDrawerHeaderClassName,
} from '@/components/drawer-layout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  resolveQuotaDisplayType,
  useSystemConfigStore,
  type CurrencyPreference,
} from '@/stores/system-config-store'

import {
  VIEW_MODES,
  getSortLabels,
  type SortOption,
  type ViewMode,
} from '../constants'
import type { PricingModel, TokenUnit } from '../types'
import type { CatalogFacets } from './catalog-facets'
import { CatalogTypeTabs } from './catalog-type-tabs'
import { PricingSidebar, type PricingSidebarProps } from './pricing-sidebar'

type SegmentOption = {
  value: string
  label?: string
  icon?: React.ComponentType<{ className?: string }>
  tooltip?: string
}

export interface PricingToolbarProps {
  filteredCount: number
  totalCount?: number
  sortBy: string
  onSortChange: (value: string) => void
  tokenUnit: TokenUnit
  onTokenUnitChange: (value: TokenUnit) => void
  viewMode: ViewMode
  onViewModeChange: (value: ViewMode) => void
  facets: CatalogFacets
  onFacetsChange: (facets: CatalogFacets) => void
  models: PricingModel[]
  isResultSetFiltered: boolean
  activeFilterCount: number
  /** The same filter set the desktop sidebar renders, reused in the sheet. */
  sidebar: PricingSidebarProps
}

function SegmentedControl(props: {
  options: SegmentOption[]
  value: string
  onChange: (value: string) => void
  ariaLabel: string
}) {
  return (
    <div
      role='group'
      aria-label={props.ariaLabel}
      className='bg-muted/70 inline-flex items-center rounded-lg p-0.5'
    >
      {props.options.map((option) => {
        const Icon = option.icon
        const isActive = option.value === props.value
        const button = (
          <button
            key={option.value}
            type='button'
            onClick={() => props.onChange(option.value)}
            aria-pressed={isActive}
            aria-label={option.label ? undefined : option.tooltip}
            className={cn(
              'inline-flex h-11 items-center justify-center rounded-md text-xs font-medium transition-all sm:h-[26px]',
              Icon && !option.label ? 'w-11 sm:w-7' : 'gap-1.5 px-2.5',
              isActive
                ? 'bg-card text-foreground shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.06)]'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {Icon && <Icon aria-hidden='true' className='size-3.5' />}
            {option.label}
          </button>
        )

        if (!option.tooltip) {
          return button
        }

        return (
          <Tooltip key={option.value}>
            <TooltipTrigger render={button} />
            <TooltipContent side='bottom' className='text-xs'>
              {option.tooltip}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}

export function PricingResultSummary(props: {
  filteredCount: number
  totalCount?: number
  isResultSetFiltered: boolean
}) {
  const { t } = useTranslation()
  const hasFilteredTotal =
    props.isResultSetFiltered && props.totalCount !== undefined

  return (
    <p
      id='model-results-status'
      role='status'
      aria-live='polite'
      aria-atomic='true'
      className='text-muted-foreground flex items-baseline gap-1 text-sm'
    >
      {hasFilteredTotal ? (
        t('Showing {{filteredCount}} of {{totalCount}} models', {
          filteredCount: props.filteredCount,
          totalCount: props.totalCount,
        })
      ) : (
        <>
          <span className='text-foreground font-semibold tabular-nums'>
            {props.filteredCount.toLocaleString()}
          </span>
          <span>{props.filteredCount === 1 ? t('model') : t('models')}</span>
        </>
      )}
    </p>
  )
}

export function PricingToolbar(props: PricingToolbarProps) {
  const { t } = useTranslation()
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const sortLabels = getSortLabels(t)

  return (
    <div className='space-y-3'>
      <CatalogTypeTabs
        models={props.models}
        facets={props.facets}
        onFacetsChange={props.onFacetsChange}
      />

      <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-center gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => setMobileFiltersOpen(true)}
            className='h-11 gap-1.5 sm:h-8 xl:hidden'
          >
            <Filter aria-hidden='true' className='size-4' />
            {t('Filter')}
            {props.activeFilterCount > 0 && (
              <Badge className='ml-0.5 size-5 justify-center p-0 text-[10px]'>
                {props.activeFilterCount}
              </Badge>
            )}
          </Button>

          <PricingResultSummary
            filteredCount={props.filteredCount}
            totalCount={props.totalCount}
            isResultSetFiltered={props.isResultSetFiltered}
          />
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <CatalogCurrencySwitch />
          <div className='hidden items-center gap-2 md:flex'>
            <SegmentedControl
              options={[
                { value: 'M', label: '/1M' },
                { value: 'K', label: '/1K' },
              ]}
              value={props.tokenUnit}
              onChange={(value) => props.onTokenUnitChange(value as TokenUnit)}
              ariaLabel={t('Token unit')}
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-11 gap-1.5 px-3 text-xs sm:h-8'
                />
              }
            >
              <ArrowUpDown aria-hidden='true' className='size-3.5' />
              <span className='text-muted-foreground'>{t('Sort')}:</span>
              <span>{sortLabels[props.sortBy as SortOption] || t('Newest')}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-48'>
              {Object.entries(sortLabels).map(([value, label]) => (
                <DropdownMenuItem
                  key={value}
                  onClick={() => props.onSortChange(value)}
                  className='gap-2'
                >
                  <Check
                    aria-hidden='true'
                    className={cn(
                      'size-4 shrink-0',
                      props.sortBy === value ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  {label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <SegmentedControl
            options={[
              {
                value: VIEW_MODES.CARD,
                icon: LayoutGrid,
                tooltip: t('Card view'),
              },
              {
                value: VIEW_MODES.TABLE,
                icon: List,
                tooltip: t('Table view'),
              },
            ]}
            value={props.viewMode}
            onChange={(value) => props.onViewModeChange(value as ViewMode)}
            ariaLabel={t('View mode')}
          />
        </div>
      </div>

      <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent
          side='right'
          className={sideDrawerContentClassName('sm:max-w-md')}
        >
          <SheetHeader className={sideDrawerHeaderClassName()}>
            <SheetTitle>{t('Filter')}</SheetTitle>
            <SheetDescription>
              {t('Filter models by provider, group, type, endpoint, and tags.')}
            </SheetDescription>
          </SheetHeader>
          <div className={sideDrawerFormClassName('gap-0')}>
            <PricingSidebar {...props.sidebar} className='p-0' />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

/**
 * USD / CNY switch for catalog prices. Each currency shows the published list
 * price where one exists. Hidden when the admin shows tokens or a custom
 * currency, which visitors cannot switch away from.
 */
function CatalogCurrencySwitch() {
  const { t } = useTranslation()
  const adminDisplayType = useSystemConfigStore(
    (s) => s.config.currency.quotaDisplayType
  )
  const preference = useSystemConfigStore((s) => s.currencyPreference)
  const setPreference = useSystemConfigStore((s) => s.setCurrencyPreference)
  if (adminDisplayType !== 'USD' && adminDisplayType !== 'CNY') return null

  return (
    <SegmentedControl
      options={[
        { value: 'USD', label: 'USD $' },
        { value: 'CNY', label: 'CNY ¥' },
      ]}
      value={resolveQuotaDisplayType(adminDisplayType, preference)}
      onChange={(value) => setPreference(value as CurrencyPreference)}
      ariaLabel={t('Price currency')}
    />
  )
}
