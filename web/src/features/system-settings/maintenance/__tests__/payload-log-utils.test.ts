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

import type { PayloadLogEntry } from '../../types'
import {
  formatPayloadBody,
  mergePayloadEntries,
  payloadStatusVariant,
  PAYLOAD_LOG_VIEWER_MAX_ENTRIES,
} from '../payload-log-utils'

const makeEntry = (overrides: Partial<PayloadLogEntry>): PayloadLogEntry => ({
  time: '2026-08-05T10:00:00.000000000+08:00',
  method: 'POST',
  path: '/v1/chat/completions',
  status: 200,
  latency_ms: 10,
  ...overrides,
})

describe('mergePayloadEntries', () => {
  test('dedups entries shared between recent fetch and live stream', () => {
    const shared = makeEntry({ request_id: 'req-1' })
    const fromRecent = [
      shared,
      makeEntry({
        request_id: 'req-2',
        time: '2026-08-05T09:59:59.000000000+08:00',
      }),
    ]
    const fromLive = [shared]
    const merged = mergePayloadEntries(fromRecent, fromLive)
    assert.equal(merged.length, 2)
  })

  test('sorts newest first and caps at the viewer limit', () => {
    const entries = Array.from({ length: 150 }, (_, i) =>
      makeEntry({
        request_id: `req-${i}`,
        time: `2026-08-05T10:${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}.000000000+08:00`,
      })
    )
    const merged = mergePayloadEntries(entries)
    assert.equal(merged.length, PAYLOAD_LOG_VIEWER_MAX_ENTRIES)
    assert.equal(merged[0].request_id, 'req-149')
    assert.equal(merged[99].request_id, 'req-50')
  })
})

describe('payloadStatusVariant', () => {
  test('maps status ranges to badge variants', () => {
    assert.equal(payloadStatusVariant(200), 'default')
    assert.equal(payloadStatusVariant(301), 'outline')
    assert.equal(payloadStatusVariant(401), 'warning')
    assert.equal(payloadStatusVariant(500), 'destructive')
    assert.equal(payloadStatusVariant(503), 'destructive')
  })
})

describe('formatPayloadBody', () => {
  test('pretty-prints valid JSON objects', () => {
    assert.equal(formatPayloadBody('{"a":1}'), '{\n  "a": 1\n}')
  })

  test('returns raw text for non-JSON and broken JSON bodies', () => {
    assert.equal(formatPayloadBody('data: chunk\n\n'), 'data: chunk\n\n')
    assert.equal(formatPayloadBody('{"a":1'), '{"a":1')
    assert.equal(formatPayloadBody(''), '')
    assert.equal(formatPayloadBody(undefined), '')
  })
})
