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

import { getPerfMetricsSummary } from '@/features/performance-metrics/api'
import { ModelCard } from '@/features/pricing/components/model-card'
import type { ModelPerfBadgeData } from '@/features/pricing/components/model-perf-badge'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'

/**
 * The selected model's catalog card, shown before the first message so the
 * user sees price, limits and recent health of what they are about to call.
 * Renders nothing when the model is not in the public catalog.
 */
export function PlaygroundModelCard(props: { modelName: string }) {
  const pricing = usePricingData()
  // Same key as the catalog grid, so the summary is shared from cache.
  const perfQuery = useQuery({
    queryKey: ['perf-metrics-summary', 24],
    queryFn: () => getPerfMetricsSummary(24),
    staleTime: 60 * 1000,
    retry: false,
  })
  const model = pricing.models.find(
    (item) => item.model_name === props.modelName
  )
  if (!model) return null
  const perf = perfQuery.data?.data?.models?.find(
    (item) => item.model_name === props.modelName
  ) as ModelPerfBadgeData | undefined

  return (
    <ul className='list-none p-0 text-left'>
      <ModelCard
        model={model}
        perf={perf}
        priceRate={pricing.priceRate}
        usdExchangeRate={pricing.usdExchangeRate}
        className='bg-card rounded-2xl border-transparent shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.03)]'
      />
    </ul>
  )
}
