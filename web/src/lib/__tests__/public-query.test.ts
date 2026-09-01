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

import { BootstrapHttpError } from '../bootstrap-http'
import {
  PUBLIC_QUERY_RETRY_DELAY_MS,
  shouldRetryPublicQuery,
} from '../public-query'

describe('public query retry policy', () => {
  test('does not retry client errors', () => {
    for (const status of [400, 401, 403, 404, 429]) {
      assert.equal(shouldRetryPublicQuery(0, { response: { status } }), false)
    }
  })

  test('does not retry client errors returned by the public Fetch client', () => {
    for (const status of [400, 401, 403, 404, 429]) {
      assert.equal(
        shouldRetryPublicQuery(0, new BootstrapHttpError(status)),
        false
      )
    }
  })

  test('retries a network or server failure once', () => {
    assert.equal(shouldRetryPublicQuery(0, new Error('offline')), true)
    assert.equal(shouldRetryPublicQuery(0, { response: { status: 503 } }), true)
    assert.equal(
      shouldRetryPublicQuery(1, { response: { status: 503 } }),
      false
    )
  })

  test('does not retry a canceled request', () => {
    assert.equal(shouldRetryPublicQuery(0, { code: 'ERR_CANCELED' }), false)
  })

  test('keeps the single retry delay short', () => {
    assert.equal(PUBLIC_QUERY_RETRY_DELAY_MS, 300)
  })
})
