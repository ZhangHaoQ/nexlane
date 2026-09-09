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

export interface BootstrapHttpResponse<T = unknown> {
  status: number
  data?: T
  error?: unknown
}

export type BootstrapFetch = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>

export class BootstrapHttpError extends Error {
  readonly status: number
  readonly data?: unknown

  constructor(status: number, data?: unknown) {
    super(`Bootstrap request failed with status ${status}`)
    this.name = 'BootstrapHttpError'
    this.status = status
    this.data = data
  }
}

async function readResponseData(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined

  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

export async function requestBootstrapJson<T = unknown>(
  input: RequestInfo | URL,
  init: RequestInit = {},
  request: BootstrapFetch = fetch
): Promise<BootstrapHttpResponse<T>> {
  try {
    const headers = new Headers(init.headers)
    headers.set('Accept-Language', 'en')
    const response = await request(input, {
      credentials: 'include',
      cache: 'no-store',
      ...init,
      headers,
    })
    return {
      status: response.status,
      data: (await readResponseData(response)) as T,
    }
  } catch (error: unknown) {
    return { status: 0, error }
  }
}

export async function fetchBootstrapJson<T = unknown>(
  input: RequestInfo | URL,
  init: RequestInit = {},
  request: BootstrapFetch = fetch
): Promise<T> {
  const response = await requestBootstrapJson<T>(input, init, request)
  if (response.status >= 200 && response.status < 300) {
    return response.data as T
  }
  if (response.error) throw response.error
  throw new BootstrapHttpError(response.status, response.data)
}
