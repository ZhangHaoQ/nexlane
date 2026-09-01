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
import { fetchBootstrapJson, type BootstrapFetch } from '@/lib/bootstrap-http'

interface StatusApiResponse {
  data?: Record<string, unknown>
}

type InFlightStatusRequest = {
  request: BootstrapFetch
  promise: Promise<Record<string, unknown> | undefined>
}

type CachedStatus = {
  request: BootstrapFetch
  data: Record<string, unknown> | undefined
  resolvedAt: number
  epoch: number
}

const STARTUP_STATUS_CACHE_MS = 1000
let inFlightStatusRequest: InFlightStatusRequest | null = null
let cachedStatus: CachedStatus | null = null
let statusCacheEpoch = 0

export function invalidateStatusCache(): void {
  statusCacheEpoch += 1
  cachedStatus = null
}

function fetchStatus(
  request: BootstrapFetch
): Promise<Record<string, unknown> | undefined> {
  return fetchBootstrapJson<StatusApiResponse>('/api/status', {}, request).then(
    (response) => response.data
  )
}

export function getStatus(
  request: BootstrapFetch = fetch,
  options: { cacheTtlMs?: number } = {}
): Promise<Record<string, unknown> | undefined> {
  const cacheTtlMs =
    options.cacheTtlMs ?? (request === fetch ? STARTUP_STATUS_CACHE_MS : 0)
  if (
    cacheTtlMs > 0 &&
    cachedStatus?.request === request &&
    cachedStatus.epoch === statusCacheEpoch &&
    Date.now() - cachedStatus.resolvedAt <= cacheTtlMs
  ) {
    return Promise.resolve(cachedStatus.data)
  }

  if (inFlightStatusRequest?.request === request) {
    return inFlightStatusRequest.promise
  }

  const requestEpoch = statusCacheEpoch
  const promise = fetchStatus(request)
    .then((data) => {
      if (cacheTtlMs > 0 && requestEpoch === statusCacheEpoch) {
        cachedStatus = {
          request,
          data,
          resolvedAt: Date.now(),
          epoch: requestEpoch,
        }
      }
      return data
    })
    .finally(() => {
      if (inFlightStatusRequest?.promise === promise) {
        inFlightStatusRequest = null
      }
    })
  inFlightStatusRequest = { request, promise }
  return promise
}
