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
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import type { ApiKey } from '../../types'
import { summarizeApiKeys } from '../api-keys-summary'

const NOW = 1_800_000_000
const DAY = 24 * 60 * 60

function key(overrides: Partial<ApiKey>): ApiKey {
  return {
    id: 1,
    name: 'k',
    key: 'abcd',
    status: 1,
    remain_quota: 100,
    used_quota: 0,
    unlimited_quota: false,
    expired_time: -1,
    created_time: NOW - 30 * DAY,
    accessed_time: NOW,
    group: '',
    auto_groups: null,
    cross_group_retry: false,
    model_limits_enabled: false,
    model_limits: '',
    allow_ips: '',
    ...overrides,
  }
}

describe('API keys summary', () => {
  test('counts only enabled keys as active', () => {
    const summary = summarizeApiKeys(
      [key({ status: 1 }), key({ status: 2 }), key({ status: 3 })],
      NOW
    )

    assert.equal(summary.active, 1)
  })

  test('sums spend across every key, including disabled ones', () => {
    const summary = summarizeApiKeys(
      [key({ used_quota: 30 }), key({ status: 2, used_quota: 20 })],
      NOW
    )

    assert.equal(summary.usedQuota, 50)
  })

  test('flags exhausted keys and limited keys under 10% left', () => {
    const summary = summarizeApiKeys(
      [
        key({ status: 4 }),
        key({ used_quota: 95, remain_quota: 5 }),
        key({ used_quota: 50, remain_quota: 50 }),
        key({ unlimited_quota: true, used_quota: 99, remain_quota: 1 }),
      ],
      NOW
    )

    assert.equal(summary.runningLow, 2)
  })

  test('counts enabled keys not used in the last 7 days as idle', () => {
    const summary = summarizeApiKeys(
      [
        key({ accessed_time: NOW - 8 * DAY }),
        key({ accessed_time: NOW - DAY }),
        key({ status: 2, accessed_time: NOW - 30 * DAY }),
      ],
      NOW
    )

    assert.equal(summary.idle, 1)
  })
})
