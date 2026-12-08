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
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { PUBLIC_QUERY_RETRY_OPTIONS } from '@/lib/public-query'
import {
  resolveQuotaDisplayType,
  useSystemConfigStore,
} from '@/stores/system-config-store'

import { getPricing } from '../api'
import { localizeDescription } from '../lib/description'
import { withListPriceCNY } from '../lib/list-price'

export function usePricingData() {
  const { status } = useStatus()
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language ?? 'en'

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['pricing'],
    queryFn: getPricing,
    staleTime: 5 * 60 * 1000,
    ...PUBLIC_QUERY_RETRY_OPTIONS,
  })

  // Ensure rates never reach zero to prevent division errors
  const priceRate = useMemo(
    () => Math.max((status?.price as number) ?? 1, 0.001),
    [status?.price]
  )
  const usdExchangeRate = useMemo(
    () => Math.max((status?.usd_exchange_rate as number) ?? priceRate, 0.001),
    [status?.usd_exchange_rate, priceRate]
  )

  const adminDisplayType = useSystemConfigStore(
    (s) => s.config.currency.quotaDisplayType
  )
  const currencyPreference = useSystemConfigStore((s) => s.currencyPreference)
  const showsCNY =
    resolveQuotaDisplayType(adminDisplayType, currencyPreference) === 'CNY'

  const models = useMemo(() => {
    if (!data?.data || !data?.vendors) return []

    const vendorMap = new Map(data.vendors.map((v) => [v.id, v]))

    return data.data.map((usdModel) => {
      const model = showsCNY
        ? withListPriceCNY(usdModel, usdExchangeRate)
        : usdModel
      const vendor = model.vendor_id
        ? vendorMap.get(model.vendor_id)
        : undefined
      return {
        ...model,
        key: model.model_name,
        description: localizeDescription(model.description, language),
        vendor_name: vendor?.name,
        vendor_icon: vendor?.icon,
        vendor_description: localizeDescription(vendor?.description, language),
        group_ratio: data.group_ratio,
      }
    })
  }, [data, showsCNY, usdExchangeRate, language])

  return {
    models,
    vendors: data?.vendors ?? [],
    groupRatio: data?.group_ratio ?? {},
    usableGroup: data?.usable_group ?? {},
    endpointMap: data?.supported_endpoint ?? {},
    autoGroups: data?.auto_groups ?? [],
    isLoading,
    isFetching,
    error,
    refetch,
    priceRate,
    usdExchangeRate,
  }
}
