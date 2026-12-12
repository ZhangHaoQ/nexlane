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

import { useAuthStore, type AuthBundle } from '../../stores/auth-store'
import {
  BootstrapHttpError,
  fetchBootstrapJson,
  requestBootstrapJson,
  type BootstrapFetch,
} from '../bootstrap-http'
import { getNotice } from '../notice-api'
import { fetchPublicApiJson } from '../public-api'
import { getStatus, invalidateStatusCache } from '../status-api'

function testAuthBundle(accessToken: string): AuthBundle {
  return {
    access_token: accessToken,
    token_type: 'Bearer',
    access_expires_at: 1_800_000_000,
    user: { id: 1, username: 'tester', role: 1 },
    session: {
      sid: 'test-session',
      current: true,
      login_method: 'password',
      ip: '',
      user_agent: '',
      created_at: 1,
      last_active_at: 1,
      expires_at: 1_800_000_000,
    },
  }
}

function recordAuthorizationHeaders(sentAuthorization: (string | null)[]) {
  const request: BootstrapFetch = async (_input, init) => {
    const authorization = new Headers(init?.headers).get('Authorization')
    sentAuthorization.push(authorization)
    if (authorization === 'Bearer expired-token') {
      return new Response(JSON.stringify({ code: 'AUTH_TOKEN_EXPIRED' }), {
        status: 401,
      })
    }
    return new Response(JSON.stringify({ success: true }), { status: 200 })
  }
  return request
}

describe('bootstrap HTTP requests', () => {
  test('uses same-origin credentials and disables the browser cache', async () => {
    let capturedInit: RequestInit | undefined
    const request: BootstrapFetch = async (_input, init) => {
      capturedInit = init
      return new Response(JSON.stringify({ success: true }), { status: 200 })
    }

    const data = await fetchBootstrapJson<{ success: boolean }>(
      '/api/status',
      {},
      request
    )

    assert.deepEqual(data, { success: true })
    assert.equal(capturedInit?.credentials, 'include')
    assert.equal(capturedInit?.cache, 'no-store')
  })

  test('preserves response status and payload for non-success responses', async () => {
    const request: BootstrapFetch = async () =>
      new Response(JSON.stringify({ code: 'AUTH_SESSION_MISMATCH' }), {
        status: 409,
      })

    await assert.rejects(
      () => fetchBootstrapJson('/api/user/auth/refresh', {}, request),
      (error: unknown) => {
        assert.ok(error instanceof BootstrapHttpError)
        assert.equal(error.status, 409)
        assert.deepEqual(error.data, { code: 'AUTH_SESSION_MISMATCH' })
        return true
      }
    )
  })

  test('returns status zero without masking network failures', async () => {
    const failure = new Error('offline')
    const response = await requestBootstrapJson('/api/setup', {}, async () => {
      throw failure
    })

    assert.equal(response.status, 0)
    assert.equal(response.error, failure)
  })

  test('keeps non-JSON error payloads available to callers', async () => {
    const response = await requestBootstrapJson(
      '/api/status',
      {},
      async () => new Response('temporarily unavailable', { status: 503 })
    )

    assert.equal(response.status, 503)
    assert.equal(response.data, 'temporarily unavailable')
  })

  test('unwraps the public status payload without the full API client', async () => {
    let requestedUrl = ''
    const status = await getStatus(async (input) => {
      requestedUrl = String(input)
      return new Response(
        JSON.stringify({ data: { system_name: 'Nexlane', price: 1 } }),
        { status: 200 }
      )
    })

    assert.equal(requestedUrl, '/api/status')
    assert.deepEqual(status, { system_name: 'Nexlane', price: 1 })
  })

  test('coalesces concurrent status reads and releases the request afterward', async () => {
    let requestCount = 0
    let releaseResponse: (() => void) | undefined
    const request: BootstrapFetch = async () => {
      requestCount += 1
      await new Promise<void>((resolve) => {
        releaseResponse = resolve
      })
      return new Response(JSON.stringify({ data: { price: requestCount } }), {
        status: 200,
      })
    }

    const first = getStatus(request)
    const second = getStatus(request)
    assert.equal(first, second)
    assert.equal(requestCount, 1)

    releaseResponse?.()
    assert.deepEqual(await Promise.all([first, second]), [
      { price: 1 },
      { price: 1 },
    ])

    const third = getStatus(request)
    assert.equal(requestCount, 2)
    releaseResponse?.()
    assert.deepEqual(await third, { price: 2 })
  })

  test('briefly reuses a resolved startup status and supports invalidation', async () => {
    let requestCount = 0
    const request: BootstrapFetch = async () => {
      requestCount += 1
      return new Response(JSON.stringify({ data: { price: requestCount } }), {
        status: 200,
      })
    }

    invalidateStatusCache()
    assert.deepEqual(await getStatus(request, { cacheTtlMs: 1000 }), {
      price: 1,
    })
    assert.deepEqual(await getStatus(request, { cacheTtlMs: 1000 }), {
      price: 1,
    })
    assert.equal(requestCount, 1)

    invalidateStatusCache()
    assert.deepEqual(await getStatus(request, { cacheTtlMs: 1000 }), {
      price: 2,
    })
    assert.equal(requestCount, 2)
    invalidateStatusCache()
  })

  test('preserves the public notice response envelope', async () => {
    let requestedUrl = ''
    const notice = await getNotice(async (input) => {
      requestedUrl = String(input)
      return new Response(
        JSON.stringify({
          success: true,
          data: 'Service is operating normally.',
        }),
        { status: 200 }
      )
    })

    assert.equal(requestedUrl, '/api/notice')
    assert.deepEqual(notice, {
      success: true,
      data: 'Service is operating normally.',
    })
  })

  test('adds the current dashboard token to public feature reads', async () => {
    useAuthStore.getState().auth.setBundle({
      access_token: 'test-access-token',
      token_type: 'Bearer',
      access_expires_at: 1_800_000_000,
      user: { id: 1, username: 'tester', role: 1 },
      session: {
        sid: 'test-session',
        current: true,
        login_method: 'password',
        ip: '',
        user_agent: '',
        created_at: 1,
        last_active_at: 1,
        expires_at: 1_800_000_000,
      },
    })

    let capturedInit: RequestInit | undefined
    try {
      await fetchPublicApiJson('/api/pricing', {}, async (_input, init) => {
        capturedInit = init
        return new Response(JSON.stringify({ success: true }), { status: 200 })
      })
    } finally {
      useAuthStore.getState().auth.reset()
    }

    const headers = new Headers(capturedInit?.headers)
    assert.equal(headers.get('Authorization'), 'Bearer test-access-token')
    assert.equal(capturedInit?.credentials, 'include')
    assert.equal(capturedInit?.cache, 'no-store')
  })

  test('retries a public read with a refreshed token after the attached token expires', async () => {
    useAuthStore.getState().auth.setBundle(testAuthBundle('expired-token'))
    const sentAuthorization: (string | null)[] = []
    let refreshCalls = 0

    try {
      const data = await fetchPublicApiJson(
        '/api/pricing',
        {},
        recordAuthorizationHeaders(sentAuthorization),
        async () => {
          refreshCalls += 1
          const bundle = testAuthBundle('fresh-token')
          useAuthStore.getState().auth.setBundle(bundle)
          return { kind: 'authenticated', bundle }
        }
      )
      assert.deepEqual(data, { success: true })
    } finally {
      useAuthStore.getState().auth.reset()
    }

    assert.equal(refreshCalls, 1)
    assert.deepEqual(sentAuthorization, [
      'Bearer expired-token',
      'Bearer fresh-token',
    ])
  })

  test('falls back to an anonymous public read when the session cannot be refreshed', async () => {
    useAuthStore.getState().auth.setBundle(testAuthBundle('expired-token'))
    const sentAuthorization: (string | null)[] = []

    try {
      const data = await fetchPublicApiJson(
        '/api/pricing',
        {},
        recordAuthorizationHeaders(sentAuthorization),
        async () => {
          useAuthStore.getState().auth.reset()
          return { kind: 'anonymous' }
        }
      )
      assert.deepEqual(data, { success: true })
    } finally {
      useAuthStore.getState().auth.reset()
    }

    assert.deepEqual(sentAuthorization, ['Bearer expired-token', null])
  })

  test('does not refresh when an anonymous public read is rejected', async () => {
    let refreshCalls = 0

    await assert.rejects(
      () =>
        fetchPublicApiJson(
          '/api/pricing',
          {},
          async () => new Response('{}', { status: 401 }),
          async () => {
            refreshCalls += 1
            return { kind: 'anonymous' }
          }
        ),
      (error: unknown) => {
        assert.ok(error instanceof BootstrapHttpError)
        assert.equal(error.status, 401)
        return true
      }
    )
    assert.equal(refreshCalls, 0)
  })
})
