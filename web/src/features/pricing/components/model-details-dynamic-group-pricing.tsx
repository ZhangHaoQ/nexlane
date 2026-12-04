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

import {
  StaticDataTable,
  staticDataTableClassNames as tableStyles,
} from '@/components/data-table'
import { GroupBadge } from '@/components/group-badge'

import {
  getDynamicPriceEntries,
  getDynamicPricingTiers,
} from '../lib/dynamic-price'
import {
  AutoGroupChain,
  type GroupPricingProps,
} from './model-details-group-chain'
import { ModelDetailsSubheading } from './model-details-section'

type DynamicPriceOptions = Parameters<typeof getDynamicPriceEntries>[1]
type DynamicPricingTier = ReturnType<typeof getDynamicPricingTiers>[number]

/** Per-group tier tables for expression-based (tiered) pricing. */
export function ModelDetailsDynamicGroupPricing(
  props: GroupPricingProps & { availableGroups: string[] }
) {
  const { t } = useTranslation()
  const tokenUnitLabel = props.tokenUnit === 'K' ? '1K' : '1M'
  const dynamicTiers = getDynamicPricingTiers(props.model)

  if (dynamicTiers.length === 0) {
    return (
      <div>
        <ModelDetailsSubheading>{t('Pricing by Group')}</ModelDetailsSubheading>
        <AutoGroupChain model={props.model} autoGroups={props.autoGroups} />
        <div className='rounded-lg border border-amber-200/70 bg-amber-50/70 p-3 dark:border-amber-500/20 dark:bg-amber-500/10'>
          <div className='text-sm font-medium text-amber-800 dark:text-amber-200'>
            {t('Special billing expression')}
          </div>
          <p className='text-muted-foreground mt-1 text-xs'>
            {t(
              'Group prices cannot be expanded because this expression is not a standard tiered pricing expression.'
            )}
          </p>
          <div className='mt-3'>
            <div className='text-muted-foreground mb-1 text-[10px] font-medium tracking-wider uppercase'>
              {t('Raw expression')}
            </div>
            <code className='text-muted-foreground bg-background/80 block max-h-28 overflow-auto rounded-md border px-2 py-1.5 font-mono text-xs break-all'>
              {props.model.billing_expr}
            </code>
          </div>
        </div>
      </div>
    )
  }

  const baseOptions: DynamicPriceOptions = {
    tokenUnit: props.tokenUnit,
    showRechargePrice: props.showRechargePrice,
    priceRate: props.priceRate,
    usdExchangeRate: props.usdExchangeRate,
    groupRatioMultiplier: 1,
  }
  const priceFields = [
    ...new Map(
      dynamicTiers
        .flatMap((tier) => getDynamicPriceEntries(tier, baseOptions))
        .map((entry) => [entry.field, entry])
    ).values(),
  ]
  const formattedPricesByGroup = new Map(
    props.availableGroups.map((group) => {
      const options = {
        ...baseOptions,
        groupRatioMultiplier: props.groupRatio[group] || 1,
      }
      return [
        group,
        new Map<DynamicPricingTier, Map<string, string>>(
          dynamicTiers.map((tier) => [
            tier,
            new Map(
              getDynamicPriceEntries(tier, options).map((entry) => [
                entry.field,
                entry.formatted,
              ])
            ),
          ])
        ),
      ] as const
    })
  )

  return (
    <div>
      <ModelDetailsSubheading>{t('Pricing by Group')}</ModelDetailsSubheading>
      <AutoGroupChain model={props.model} autoGroups={props.autoGroups} />
      <div className='space-y-3'>
        {props.availableGroups.map((group) => {
          const formattedPricesByTier = formattedPricesByGroup.get(group)

          return (
            <div key={group} className='overflow-hidden rounded-lg border'>
              <div className='bg-muted/30 flex items-center justify-between gap-3 border-b px-3 py-2'>
                <GroupBadge group={group} size='sm' />
                <span className='text-muted-foreground font-mono text-xs'>
                  {props.groupRatio[group] || 1}x
                </span>
              </div>
              <StaticDataTable
                className={tableStyles.embeddedContainer}
                tableClassName='text-sm'
                headerRowClassName='hover:bg-transparent'
                data={dynamicTiers}
                getRowKey={(tier, tierIndex) =>
                  `${group}-${tier.label || tierIndex}`
                }
                columns={[
                  {
                    id: 'tier',
                    header: t('Tier'),
                    className: tableStyles.compactHeaderCell,
                    cellClassName: 'text-muted-foreground py-2.5',
                    cell: (tier) => tier.label || t('Default'),
                  },
                  ...priceFields.map((fieldEntry) => ({
                    id: fieldEntry.field,
                    header: t(fieldEntry.shortLabel),
                    className: tableStyles.compactHeaderCellRight,
                    cellClassName: 'py-2.5 text-right font-mono tabular-nums',
                    cell: (tier: DynamicPricingTier) =>
                      formattedPricesByTier?.get(tier)?.get(fieldEntry.field) ??
                      '-',
                  })),
                ]}
              />
            </div>
          )
        })}
        <p className='text-muted-foreground/70 text-[11px]'>
          {t('Prices shown per')} {tokenUnitLabel} tokens
        </p>
      </div>
    </div>
  )
}
