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
import { refreshAuthentication, type RefreshOutcome } from '@/lib/auth-session'
import {
  BootstrapHttpError,
  requestBootstrapJson,
  type BootstrapFetch,
} from '@/lib/bootstrap-http'
import { useAuthStore } from '@/stores/auth-store'

function withAccessToken(init: RequestInit, accessToken: string | null) {
  const headers = new Headers(init.headers)
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }
  return { ...init, headers }
}

/**
 * Reads a public endpoint, attaching the dashboard token when one exists so
 * signed-in visitors see their own groups. The in-memory access token expires
 * after a few minutes without being refreshed proactively, so a 401 caused by
 * the token we attached is retried once with a refreshed token, or without
 * credentials when the session cannot be refreshed. Public data must never be
 * blocked by a stale dashboard session.
 */
export async function fetchPublicApiJson<T = unknown>(
  input: RequestInfo | URL,
  init: RequestInit = {},
  request: BootstrapFetch = fetch,
  refresh: () => Promise<RefreshOutcome> = refreshAuthentication
): Promise<T> {
  const callerSetAuthorization = new Headers(init.headers).has('Authorization')
  const accessToken = useAuthStore.getState().auth.accessToken
  let response = await requestBootstrapJson<T>(
    input,
    withAccessToken(init, accessToken),
    request
  )

  if (response.status === 401 && accessToken && !callerSetAuthorization) {
    const outcome = await refresh()
    const refreshedToken =
      outcome.kind === 'authenticated'
        ? useAuthStore.getState().auth.accessToken
        : null
    response = await requestBootstrapJson<T>(
      input,
      withAccessToken(init, refreshedToken),
      request
    )
  }

  if (response.status >= 200 && response.status < 300) {
    return response.data as T
  }
  if (response.error) throw response.error
  throw new BootstrapHttpError(response.status, response.data)
}
