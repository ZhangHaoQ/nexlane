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
import type { SeoMetadata } from '@/lib/seo'
import { createSiteStructuredData } from '@/lib/site-structured-data'

function setMetaContent(
  attribute: 'name' | 'property',
  value: string,
  content: string
) {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${value}"]`
  )
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, value)
    document.head.appendChild(element)
  }
  element.content = content
}

function setCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  )
  if (!href) {
    element?.remove()
    return
  }
  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.appendChild(element)
  }
  element.href = href
}

function setOptionalMetaContent(
  attribute: 'name' | 'property',
  value: string,
  content: string
) {
  if (!content) {
    document.head
      .querySelector<HTMLMetaElement>(`meta[${attribute}="${value}"]`)
      ?.remove()
    return
  }
  setMetaContent(attribute, value, content)
}

function setSiteStructuredData(enabled: boolean, systemName: string) {
  const id = 'nexlane-site-structured-data'
  let element = document.head.querySelector<HTMLScriptElement>(`#${id}`)

  if (!enabled) {
    element?.remove()
    return
  }

  if (!element) {
    element = document.createElement('script')
    element.id = id
    element.type = 'application/ld+json'
    document.head.appendChild(element)
  }

  element.textContent = JSON.stringify(createSiteStructuredData(systemName))
}

export function applySeoMetadataToDocument(
  metadata: SeoMetadata,
  brand: string,
  options: { includeSiteStructuredData?: boolean } = {}
) {
  document.title = metadata.title
  setMetaContent('name', 'title', metadata.title)
  setMetaContent('name', 'description', metadata.description)
  setMetaContent('name', 'keywords', metadata.keywords)
  setMetaContent('name', 'robots', metadata.robots)
  setCanonical(metadata.canonical)

  setMetaContent('property', 'og:type', 'website')
  setMetaContent('property', 'og:site_name', brand)
  setMetaContent('property', 'og:locale', metadata.locale)
  setMetaContent('property', 'og:title', metadata.title)
  setMetaContent('property', 'og:description', metadata.description)
  setOptionalMetaContent('property', 'og:url', metadata.canonical)
  setMetaContent('property', 'og:image', metadata.image)
  setMetaContent('property', 'og:image:secure_url', metadata.image)
  setMetaContent('property', 'og:image:alt', metadata.imageAlt)
  setMetaContent('property', 'og:image:type', metadata.imageType)
  setMetaContent('property', 'og:image:width', String(metadata.imageWidth))
  setMetaContent('property', 'og:image:height', String(metadata.imageHeight))

  setMetaContent('name', 'twitter:card', 'summary_large_image')
  setMetaContent('name', 'twitter:site', metadata.socialAccount)
  setMetaContent('name', 'twitter:title', metadata.title)
  setMetaContent('name', 'twitter:description', metadata.description)
  setMetaContent('name', 'twitter:image', metadata.image)
  setMetaContent('name', 'twitter:image:alt', metadata.imageAlt)
  setSiteStructuredData(options.includeSiteStructuredData === true, brand)
}
