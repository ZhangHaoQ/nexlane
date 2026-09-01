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
import { requestToastHost } from '@/lib/toast-host'

type ToastKind = 'error' | 'success'

type ToastModule = {
  toast: {
    error: (message: string) => unknown
    success: (message: string) => unknown
  }
}

type ToastModuleLoader = () => Promise<ToastModule>
type ToastHostRequester = () => void

/**
 * Keep the notification library outside the public-page entry bundle while
 * preserving the first error raised before its async chunk has loaded.
 */
export function createLazyErrorToast(
  loadModule: ToastModuleLoader,
  requestHost: ToastHostRequester = requestToastHost
) {
  return createLazyToast('error', loadModule, requestHost)
}

export function createLazySuccessToast(
  loadModule: ToastModuleLoader,
  requestHost: ToastHostRequester = requestToastHost
) {
  return createLazyToast('success', loadModule, requestHost)
}

function createLazyToast(
  kind: ToastKind,
  loadModule: ToastModuleLoader,
  requestHost: ToastHostRequester
) {
  let modulePromise: Promise<ToastModule> | null = null

  return async (message: string): Promise<void> => {
    requestHost()
    try {
      modulePromise ??= loadModule().catch((error) => {
        modulePromise = null
        throw error
      })

      const { toast } = await modulePromise
      toast[kind](message)
    } catch {
      // Notifications are best-effort. The original request error remains
      // available to the caller even when the optional UI chunk cannot load.
    }
  }
}

export const showErrorToast = createLazyErrorToast(() => import('sonner'))
export const showSuccessToast = createLazySuccessToast(() => import('sonner'))
