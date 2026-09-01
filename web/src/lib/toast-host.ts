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
export const TOAST_HOST_REQUESTED_EVENT = 'lakelm:toast-host-requested'

const TOASTLESS_PUBLIC_PATHS = new Set([
  '/',
  '/about',
  '/ai-companion-api',
  '/character-chat-api',
  '/docs',
  '/pricing',
  '/privacy-policy',
  '/rankings',
  '/roleplay-ai-api',
  '/user-agreement',
])

let toastHostRequested = false

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/'
  return pathname.replace(/\/+$/, '') || '/'
}

export function shouldMountToastHostByDefault(pathname: string): boolean {
  const normalizedPath = normalizePathname(pathname)
  if (TOASTLESS_PUBLIC_PATHS.has(normalizedPath)) return false
  return !normalizedPath.startsWith('/pricing/')
}

export function wasToastHostRequested(): boolean {
  return toastHostRequested
}

export function requestToastHost(): void {
  toastHostRequested = true
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(TOAST_HOST_REQUESTED_EVENT))
  }
}
