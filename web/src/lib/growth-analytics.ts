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
// Aggregate first-party events: no cookies, persistent visitor IDs, URLs,
// free-text campaign values, IP addresses, or customer content are sent.
const paths = new Set([
  '/',
  '/about',
  '/docs',
  '/pricing',
  '/sign-up',
  '/sign-in',
  '/wallet',
  '/keys',
  '/roleplay-ai-api',
  '/character-chat-api',
  '/ai-companion-api',
  '/openai-compatible-api',
  '/llm-cost-calculator',
])
const sources = new Set([
  'google',
  'bing',
  'reddit',
  'x',
  'github',
  'youtube',
  'newsletter',
])
type EventName =
  | 'page_view'
  | 'support_click'
  | 'signup_click'
  | 'docs_click'
  | 'pricing_click'
  | 'wallet_click'
export function analyticsPath(path: string): string | null {
  const normalized = path.replace(/\/+$/, '') || '/'
  if (normalized.startsWith('/pricing/')) return '/pricing/model'
  return paths.has(normalized) ? normalized : null
}
export function analyticsSource(search: string): string {
  const source = new URLSearchParams(search).get('utm_source')?.toLowerCase()
  if (!source) return 'unattributed'
  return sources.has(source) ? source : 'other'
}
export function trackGrowthEvent(name: EventName) {
  try {
    if (
      navigator.doNotTrack === '1' ||
      (navigator as Navigator & { globalPrivacyControl?: boolean })
        .globalPrivacyControl
    ) {
      return
    }
    const path = analyticsPath(window.location.pathname)
    if (!path) return
    const event = {
      event_id: crypto.randomUUID(),
      name,
      path,
      source: analyticsSource(window.location.search),
    }
    void fetch('/api/growth/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      body: JSON.stringify(event),
    }).catch(() => {})
  } catch {
    /* Analytics must never interrupt the product. */
  }
}
export function installGrowthClicks() {
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return
    const anchor = event.target.closest('a')
    if (!anchor) return
    if (anchor.getAttribute('href') === 'mailto:support@lakelm.com') {
      trackGrowthEvent('support_click')
      return
    }
    const url = new URL(anchor.href, window.location.origin)
    if (url.origin !== window.location.origin) return
    const events: Record<string, EventName> = {
      '/sign-up': 'signup_click',
      '/docs': 'docs_click',
      '/pricing': 'pricing_click',
      '/wallet': 'wallet_click',
    }
    const name = events[url.pathname]
    if (name) trackGrowthEvent(name)
  })
}

// Query filters, hash navigation and route revalidation do not represent a new
// page. Keep only the last pathname in memory; back/forward visits still count.
export function createPageViewTracker(record = trackGrowthEvent) {
  let previousPath: string | undefined
  return (pathname: string) => {
    const path = pathname.replace(/\/+$/, '') || '/'
    if (path === previousPath) return
    previousPath = path
    record('page_view')
  }
}
