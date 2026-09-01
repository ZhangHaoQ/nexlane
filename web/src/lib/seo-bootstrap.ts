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
import { normalizeSeoPathname } from '@/lib/seo-routes'
import { SITE_ORIGIN } from '@/lib/site-identity'

export type DocumentSeoSnapshot = {
  canonicalHref?: string | null
  siteName?: string | null
  title?: string | null
  description?: string | null
  keywords?: string | null
  robots?: string | null
}

export function readDocumentSeoSnapshot(): DocumentSeoSnapshot {
  if (typeof document === 'undefined') return {}

  const namedMetaContent = (name: string) =>
    document.head
      .querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
      ?.getAttribute('content')

  return {
    canonicalHref: document.head
      .querySelector<HTMLLinkElement>('link[rel="canonical"]')
      ?.getAttribute('href'),
    siteName: document.head
      .querySelector<HTMLMetaElement>('meta[property="og:site_name"]')
      ?.getAttribute('content'),
    title: namedMetaContent('title'),
    description: namedMetaContent('description'),
    keywords: namedMetaContent('keywords'),
    robots: namedMetaContent('robots'),
  }
}

function hasText(value: string | null | undefined): value is string {
  return Boolean(value?.trim())
}

export function shouldActivateClientSeo(
  pathname: string,
  brand: string,
  snapshot: DocumentSeoSnapshot
): boolean {
  if (snapshot.siteName?.trim() !== brand.trim()) return true
  if (
    !hasText(snapshot.title) ||
    !hasText(snapshot.description) ||
    !hasText(snapshot.keywords) ||
    !hasText(snapshot.robots)
  ) {
    return true
  }
  if (!snapshot.canonicalHref) return true

  try {
    const canonical = new URL(snapshot.canonicalHref, SITE_ORIGIN)
    return (
      canonical.origin !== SITE_ORIGIN ||
      normalizeSeoPathname(canonical.pathname) !==
        normalizeSeoPathname(pathname)
    )
  } catch {
    return true
  }
}

export function documentSeoNeedsClientUpdate(
  pathname: string,
  brand: string
): boolean {
  return shouldActivateClientSeo(pathname, brand, readDocumentSeoSnapshot())
}
