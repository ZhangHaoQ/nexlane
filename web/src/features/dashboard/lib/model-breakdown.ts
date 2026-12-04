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
import type { QuotaDataItem } from '../types'

export type ModelBreakdownMetric = 'cost' | 'usage'

export type ModelBreakdownRow = {
  model: string
  requests: number
  tokens: number
  quota: number
}

/** Sum the per-bucket quota rows into one row per model, largest first. */
export function buildModelBreakdown(
  data: QuotaDataItem[],
  metric: ModelBreakdownMetric
): ModelBreakdownRow[] {
  const byModel = new Map<string, ModelBreakdownRow>()
  for (const item of data) {
    const model = item.model_name || '—'
    const row = byModel.get(model) ?? {
      model,
      requests: 0,
      tokens: 0,
      quota: 0,
    }
    row.requests += Number(item.count) || 0
    row.tokens += Number(item.token_used) || 0
    row.quota += Number(item.quota) || 0
    byModel.set(model, row)
  }
  const key = metric === 'cost' ? 'quota' : 'tokens'
  return [...byModel.values()].sort((a, b) => b[key] - a[key])
}
