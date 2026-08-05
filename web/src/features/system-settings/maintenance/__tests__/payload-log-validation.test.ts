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

import { payloadLogSchema } from '../payload-log-schema'

const validPayload = {
  payload_log_setting: {
    enabled: true,
    dir: '',
    max_body_kb: 256,
    max_file_size_mb: 100,
    max_backups: 10,
    max_age_days: 7,
    compress: false,
    queue_size: 4096,
  },
}

describe('payload log settings validation', () => {
  test('accepts the default values', () => {
    const result = payloadLogSchema.safeParse(validPayload)
    assert.equal(result.success, true)
  })

  test('coerces numeric strings from number inputs', () => {
    const result = payloadLogSchema.safeParse({
      payload_log_setting: {
        ...validPayload.payload_log_setting,
        max_body_kb: '512',
        queue_size: '128',
      },
    })
    assert.equal(result.success, true)
    if (result.success) {
      assert.equal(result.data.payload_log_setting.max_body_kb, 512)
      assert.equal(result.data.payload_log_setting.queue_size, 128)
    }
  })

  test('rejects non-positive body size, file size and queue size', () => {
    for (const key of ['max_body_kb', 'max_file_size_mb', 'queue_size']) {
      for (const bad of [0, -1]) {
        const result = payloadLogSchema.safeParse({
          payload_log_setting: {
            ...validPayload.payload_log_setting,
            [key]: bad,
          },
        })
        assert.equal(result.success, false, `${key}=${bad} should fail`)
      }
    }
  })

  test('rejects negative retention values but allows zero (keep all)', () => {
    for (const key of ['max_backups', 'max_age_days']) {
      const zero = payloadLogSchema.safeParse({
        payload_log_setting: { ...validPayload.payload_log_setting, [key]: 0 },
      })
      assert.equal(zero.success, true, `${key}=0 should pass`)
      const negative = payloadLogSchema.safeParse({
        payload_log_setting: { ...validPayload.payload_log_setting, [key]: -1 },
      })
      assert.equal(negative.success, false, `${key}=-1 should fail`)
    }
  })
})
