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
import { API_KEY_STATUS } from '../constants'
import type { ApiKey } from '../types'

/** The token list endpoint caps a page at 100 keys. */
export const SUMMARY_PAGE_SIZE = 100

/** A limited key with less than this share of its quota left. */
const RUNNING_LOW_SHARE = 0.1
const IDLE_SECONDS = 7 * 24 * 60 * 60

export type ApiKeysSummary = {
  active: number
  usedQuota: number
  runningLow: number
  idle: number
}

/**
 * Headline numbers for the keys page: enabled keys, lifetime spend, enabled
 * keys that are exhausted or nearly so, and enabled keys idle for a week.
 */
export function summarizeApiKeys(
  keys: ApiKey[],
  nowSeconds: number
): ApiKeysSummary {
  let active = 0
  let usedQuota = 0
  let runningLow = 0
  let idle = 0
  for (const key of keys) {
    usedQuota += key.used_quota
    if (key.status === API_KEY_STATUS.EXHAUSTED) {
      runningLow += 1
      continue
    }
    if (key.status !== API_KEY_STATUS.ENABLED) continue
    active += 1
    const total = key.used_quota + key.remain_quota
    if (!key.unlimited_quota && total > 0) {
      if (key.remain_quota / total < RUNNING_LOW_SHARE) runningLow += 1
    }
    if (nowSeconds - key.accessed_time > IDLE_SECONDS) idle += 1
  }
  return { active, usedQuota, runningLow, idle }
}
