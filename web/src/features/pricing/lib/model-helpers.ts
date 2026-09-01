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
import { EXCLUDED_GROUPS, FILTER_ALL, QUOTA_TYPE_VALUES } from '../constants'
import type { PricingModel } from '../types'

// ----------------------------------------------------------------------------
// Model Helper Utilities
// ----------------------------------------------------------------------------

const TOKEN_COUNT_FORMAT = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 1,
})

/**
 * Format a backend-provided token count for compact catalog display.
 * Invalid and unknown values remain absent instead of implying a limit.
 */
export function formatCatalogTokenCount(tokens?: number): string | null {
  if (typeof tokens !== 'number' || !Number.isFinite(tokens) || tokens <= 0) {
    return null
  }

  if (tokens >= 1_000_000) {
    return `${TOKEN_COUNT_FORMAT.format(tokens / 1_000_000)}M`
  }
  if (tokens >= 1_000) {
    return `${TOKEN_COUNT_FORMAT.format(tokens / 1_000)}K`
  }
  return TOKEN_COUNT_FORMAT.format(tokens)
}

function normalizedCatalogValues(values?: readonly string[]): Set<string> {
  return new Set(
    (values || []).map((value) => value.trim().toLowerCase()).filter(Boolean)
  )
}

function sharedCatalogValueCount(
  left: Set<string>,
  right: Set<string>
): number {
  let count = 0
  for (const value of left) {
    if (right.has(value)) count += 1
  }
  return count
}

function hasSameVendor(
  current: PricingModel,
  candidate: PricingModel
): boolean {
  if (
    current.vendor_id != null &&
    candidate.vendor_id != null &&
    current.vendor_id === candidate.vendor_id
  ) {
    return true
  }

  const currentName = current.vendor_name?.trim().toLowerCase()
  const candidateName = candidate.vendor_name?.trim().toLowerCase()
  return Boolean(currentName && candidateName && currentName === candidateName)
}

function catalogContextDistance(current?: number, candidate?: number): number {
  if (
    typeof current !== 'number' ||
    !Number.isFinite(current) ||
    current <= 0 ||
    typeof candidate !== 'number' ||
    !Number.isFinite(candidate) ||
    candidate <= 0
  ) {
    return Number.POSITIVE_INFINITY
  }
  return Math.abs(Math.log(current / candidate))
}

/**
 * Select deterministic model links for comparison without inventing a
 * recommendation. Provider identity and explicit catalog capabilities carry
 * the strongest weight; context distance is used only as a tie-breaker.
 */
export function selectModelComparisonCandidates(
  current: PricingModel,
  models: readonly PricingModel[],
  limit = 3
): PricingModel[] {
  const cappedLimit = Math.max(0, Math.floor(limit))
  if (cappedLimit === 0) return []

  const currentName = current.model_name.trim()
  const currentCapabilities = normalizedCatalogValues(current.capabilities)
  const currentEndpoints = normalizedCatalogValues(
    current.supported_endpoint_types
  )
  const seenNames = new Set<string>()

  return models
    .filter((model) => {
      const modelName = model.model_name.trim()
      if (!modelName || modelName === currentName || seenNames.has(modelName)) {
        return false
      }
      seenNames.add(modelName)
      return true
    })
    .map((model) => {
      const sharedCapabilities = sharedCatalogValueCount(
        currentCapabilities,
        normalizedCatalogValues(model.capabilities)
      )
      const sharedEndpoints = sharedCatalogValueCount(
        currentEndpoints,
        normalizedCatalogValues(model.supported_endpoint_types)
      )
      const score =
        (hasSameVendor(current, model) ? 100 : 0) +
        sharedCapabilities * 10 +
        sharedEndpoints * 5 +
        (current.quota_type === model.quota_type ? 1 : 0)

      return {
        model,
        score,
        contextDistance: catalogContextDistance(
          current.context_length,
          model.context_length
        ),
      }
    })
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.contextDistance - right.contextDistance ||
        left.model.model_name.localeCompare(right.model.model_name, 'en')
    )
    .slice(0, cappedLimit)
    .map((entry) => entry.model)
}

/**
 * Get available groups for a model
 */
export function getAvailableGroups(
  model: PricingModel,
  usableGroup: Record<string, { desc: string; ratio: number }>
): string[] {
  const modelEnableGroups = Array.isArray(model.enable_groups)
    ? model.enable_groups
    : []

  return Object.keys(usableGroup)
    .filter((g) => !EXCLUDED_GROUPS.includes(g))
    .filter((g) => modelEnableGroups.includes(g))
}

/**
 * Read a configured group ratio while preserving valid zero ratios.
 */
export function getConfiguredGroupRatio(
  groupRatio: Record<string, number>,
  group: string
): number {
  const ratio = groupRatio[group]
  return typeof ratio === 'number' && Number.isFinite(ratio) ? ratio : 1
}

/**
 * Resolve the group ratio used by model square summary prices.
 *
 * When no specific group is selected, the model square shows the best price
 * available to the viewer. When a group filter is active, it shows that
 * group's price instead.
 */
export function getDisplayGroupRatio(
  model: PricingModel,
  selectedGroup?: string
): number {
  const modelEnableGroups = Array.isArray(model.enable_groups)
    ? model.enable_groups
    : []
  const groupRatio = model.group_ratio || {}

  if (
    selectedGroup &&
    selectedGroup !== FILTER_ALL &&
    modelEnableGroups.includes(selectedGroup)
  ) {
    return getConfiguredGroupRatio(groupRatio, selectedGroup)
  }

  if (modelEnableGroups.length === 0) {
    return 1
  }

  let minRatio = Number.POSITIVE_INFINITY

  for (const group of modelEnableGroups) {
    const ratio = groupRatio[group]
    if (
      typeof ratio === 'number' &&
      Number.isFinite(ratio) &&
      ratio < minRatio
    ) {
      minRatio = ratio
    }
  }

  return minRatio === Number.POSITIVE_INFINITY ? 1 : minRatio
}

/**
 * Replace model placeholder in endpoint path
 */
export function replaceModelInPath(path: string, modelName: string): string {
  return path.replaceAll('{model}', modelName)
}

/**
 * Check if model is token-based pricing
 */
export function isTokenBasedModel(model: PricingModel): boolean {
  return model.quota_type === QUOTA_TYPE_VALUES.TOKEN
}
