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

import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import type { PricingModel, PricingVendor } from '@/features/pricing/types'
import { getRankings } from '@/features/rankings/api'
import { usePublicModuleLinkPolicy } from '@/hooks/use-public-module-link-policy'
import { PUBLIC_QUERY_RETRY_OPTIONS } from '@/lib/public-query'

export const HOME_FEATURED_MODEL_COUNT = 6
export const HOME_FALLBACK_EXAMPLE_MODEL = 'gpt-4o-mini'

export type HomeVendor = PricingVendor & { modelCount: number }

/**
 * Real catalog data shared by the built-in home sections. Every value comes
 * from `/api/pricing` or `/api/rankings`; callers hide whatever is empty.
 */
export function useHomeCatalog() {
  const pricing = usePricingData()
  const rankingsPolicy = usePublicModuleLinkPolicy('rankings')
  const rankings = useQuery({
    queryKey: ['rankings', 'week'],
    queryFn: () => getRankings('week'),
    staleTime: 5 * 60 * 1000,
    enabled: rankingsPolicy.available,
    ...PUBLIC_QUERY_RETRY_OPTIONS,
  })

  const vendors = useMemo<HomeVendor[]>(() => {
    const counts = new Map<number, number>()
    for (const model of pricing.models) {
      if (model.vendor_id == null) continue
      counts.set(model.vendor_id, (counts.get(model.vendor_id) ?? 0) + 1)
    }
    return pricing.vendors
      .map((vendor) => ({ ...vendor, modelCount: counts.get(vendor.id) ?? 0 }))
      .filter((vendor) => vendor.modelCount > 0)
  }, [pricing.models, pricing.vendors])

  // One model per vendor first so the featured row shows catalog breadth.
  const featuredModels = useMemo<PricingModel[]>(() => {
    const picked: PricingModel[] = []
    const seenVendors = new Set<number | undefined>()
    for (const model of pricing.models) {
      if (picked.length >= HOME_FEATURED_MODEL_COUNT) break
      if (seenVendors.has(model.vendor_id)) continue
      seenVendors.add(model.vendor_id)
      picked.push(model)
    }
    for (const model of pricing.models) {
      if (picked.length >= HOME_FEATURED_MODEL_COUNT) break
      if (!picked.includes(model)) picked.push(model)
    }
    return picked
  }, [pricing.models])

  const weeklyTokens = useMemo(() => {
    const rankedVendors = rankings.data?.success
      ? rankings.data.data?.vendors
      : undefined
    if (!rankedVendors?.length) return 0
    return rankedVendors.reduce(
      (total, vendor) => total + (Number(vendor.total_tokens) || 0),
      0
    )
  }, [rankings.data])

  return {
    models: pricing.models,
    vendors,
    featuredModels,
    exampleModel: featuredModels[0]?.model_name ?? HOME_FALLBACK_EXAMPLE_MODEL,
    weeklyTokens,
    isLoading: pricing.isLoading,
    priceRate: pricing.priceRate,
    usdExchangeRate: pricing.usdExchangeRate,
  }
}
