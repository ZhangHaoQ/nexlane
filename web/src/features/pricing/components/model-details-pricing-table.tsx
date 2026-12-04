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
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  StaticDataTable,
  staticDataTableClassNames as tableStyles,
} from '@/components/data-table'
import { GroupBadge } from '@/components/group-badge'

import { isDynamicPricingModel } from '../lib/dynamic-price'
import {
  formatCatalogTokenCount,
  getAvailableGroups,
  isTokenBasedModel,
} from '../lib/model-helpers'
import { formatFixedPrice, formatGroupPrice } from '../lib/price'
import type { PriceType } from '../types'
import { ModelDetailsDynamicGroupPricing } from './model-details-dynamic-group-pricing'
import {
  AutoGroupChain,
  type GroupPricingProps,
} from './model-details-group-chain'
import { ModelDetailsSubheading } from './model-details-section'

const HEAD = tableStyles.compactHeaderCell
const HEAD_RIGHT = tableStyles.compactHeaderCellRight
const NUMERIC = 'py-2.5 text-right font-mono tabular-nums'

export function ModelDetailsGroupPricing(props: GroupPricingProps) {
  const { t } = useTranslation()
  const availableGroups = useMemo(
    () => getAvailableGroups(props.model, props.usableGroup || {}),
    [props.model, props.usableGroup]
  )
  const isTokenBased = isTokenBasedModel(props.model)
  const tokenUnitLabel = props.tokenUnit === 'K' ? '1K' : '1M'
  const contextLength = formatCatalogTokenCount(props.model.context_length)

  const extraPriceTypes = useMemo(() => {
    const types: { label: string; type: PriceType }[] = []
    if (props.model.cache_ratio != null) {
      types.push({ label: t('Cache read'), type: 'cache' })
    }
    if (props.model.create_cache_ratio != null) {
      types.push({ label: t('Cache write'), type: 'create_cache' })
    }
    if (props.model.image_ratio != null) {
      types.push({ label: t('Image'), type: 'image' })
    }
    if (props.model.audio_ratio != null) {
      types.push({ label: t('Audio In'), type: 'audio_input' })
    }
    if (
      props.model.audio_ratio != null &&
      props.model.audio_completion_ratio != null
    ) {
      types.push({ label: t('Audio Out'), type: 'audio_output' })
    }
    return types
  }, [props.model, t])

  if (availableGroups.length === 0) {
    return (
      <div>
        <ModelDetailsSubheading>{t('Pricing by Group')}</ModelDetailsSubheading>
        <AutoGroupChain model={props.model} autoGroups={props.autoGroups} />
        <p className='text-muted-foreground rounded-lg border border-dashed px-3 py-4 text-sm'>
          {t(
            'This model is not available in any group, or no group pricing information is configured.'
          )}
        </p>
      </div>
    )
  }

  if (isDynamicPricingModel(props.model)) {
    return (
      <ModelDetailsDynamicGroupPricing
        {...props}
        availableGroups={availableGroups}
      />
    )
  }

  const renderGroupPrice = (group: string, type: PriceType) =>
    formatGroupPrice(
      props.model,
      group,
      type,
      props.tokenUnit,
      props.showRechargePrice,
      props.priceRate,
      props.usdExchangeRate,
      props.groupRatio
    )
  const priceColumns = isTokenBased
    ? [
        { label: t('Input'), type: 'input' as PriceType },
        { label: t('Output'), type: 'output' as PriceType },
        ...extraPriceTypes,
      ].map((column) => ({
        id: column.type,
        header: column.label,
        className: HEAD_RIGHT,
        cellClassName: NUMERIC,
        cell: (group: string) => renderGroupPrice(group, column.type),
      }))
    : [
        {
          id: 'price',
          header: t('Per request'),
          className: HEAD_RIGHT,
          cellClassName: NUMERIC,
          cell: (group: string) =>
            formatFixedPrice(
              props.model,
              group,
              props.showRechargePrice,
              props.priceRate,
              props.usdExchangeRate,
              props.groupRatio
            ),
        },
      ]

  return (
    <div>
      <ModelDetailsSubheading>{t('Pricing by Group')}</ModelDetailsSubheading>
      <AutoGroupChain model={props.model} autoGroups={props.autoGroups} />
      <StaticDataTable
        className={tableStyles.sectionContainer}
        tableClassName='text-sm'
        headerRowClassName={tableStyles.mutedHeaderRow}
        getRowClassName={() => 'hover:bg-muted/20'}
        data={availableGroups}
        getRowKey={(group) => group}
        columns={[
          {
            id: 'group',
            header: t('Group'),
            className: HEAD,
            cellClassName: 'py-2.5',
            cell: (group) => (
              <span className='flex items-center gap-2'>
                <GroupBadge group={group} size='sm' />
                <span className='text-muted-foreground font-mono text-xs'>
                  {props.groupRatio[group] || 1}x
                </span>
              </span>
            ),
          },
          ...priceColumns,
          ...(contextLength
            ? [
                {
                  id: 'context',
                  header: t('Context'),
                  className: HEAD_RIGHT,
                  cellClassName: `${NUMERIC} text-muted-foreground`,
                  cell: () => contextLength,
                },
              ]
            : []),
        ]}
      />
      {isTokenBased && (
        <p className='text-muted-foreground/70 mt-2 text-[11px]'>
          {t('Prices shown per')} {tokenUnitLabel} tokens
        </p>
      )}
    </div>
  )
}
