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
import fs from 'node:fs/promises'
import path from 'node:path'

const identity = JSON.parse(
  await fs.readFile(path.resolve('src/lib/site-identity.json'), 'utf8')
)
const pages = JSON.parse(
  await fs.readFile(path.resolve('src/lib/seo-public-pages.json'), 'utf8')
)
const html = await fs.readFile(path.resolve('index.html'), 'utf8')
const home = pages['/']

assert.match(identity.origin, /^https:\/\/[^/]+$/)
assert.ok(identity.brand.trim())
assert.ok(identity.language.trim())
assert.ok(identity.locale.trim())
assert.match(identity.social.account, /^@\S+$/)
assert.equal(new URL(identity.social.profile).protocol, 'https:')
for (const asset of [identity.socialImage, identity.organization.logo]) {
  assert.match(asset.path, /^\/[a-z0-9][a-z0-9./-]+$/i)
  assert.ok(asset.type.trim())
  assert.ok(Number.isInteger(asset.width) && asset.width > 0)
  assert.ok(Number.isInteger(asset.height) && asset.height > 0)
}
assert.ok(identity.socialImage.alt.trim())
assert.ok(identity.organization.description.trim())
assert.ok(identity.organization.alternateNames.length > 0)
assert.ok(home?.title && home.description && home.keywords && home.indexable)

function decodeHtml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
}

function getAttribute(tag, name) {
  const match = tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i'))
  return match ? decodeHtml(match[1]) : null
}

function getMetaContent(attribute, value) {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (getAttribute(match[0], attribute) === value) {
      return getAttribute(match[0], 'content')
    }
  }
  return null
}

const expectedTitle = `${identity.brand} | ${home.title}`
const socialImageUrl = `${identity.origin}${identity.socialImage.path}`
const socialImageAlt = `${identity.brand}: ${identity.socialImage.alt}`
const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i)
const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)].find(
  (match) => getAttribute(match[0], 'rel') === 'canonical'
)

assert.equal(
  getAttribute(html.match(/<html\b[^>]*>/i)?.[0] || '', 'lang'),
  identity.language
)
assert.equal(decodeHtml(titleMatch?.[1]?.trim() || ''), expectedTitle)
assert.equal(getMetaContent('name', 'title'), expectedTitle)
assert.equal(getMetaContent('name', 'description'), home.description)
assert.equal(getMetaContent('name', 'keywords'), home.keywords)
assert.equal(
  getMetaContent('name', 'robots'),
  'index, follow, max-image-preview:large'
)
assert.equal(
  getAttribute(canonicalTag?.[0] || '', 'href'),
  `${identity.origin}/`
)
assert.equal(getMetaContent('property', 'og:site_name'), identity.brand)
assert.equal(getMetaContent('property', 'og:locale'), identity.locale)
assert.equal(getMetaContent('property', 'og:title'), expectedTitle)
assert.equal(getMetaContent('property', 'og:description'), home.description)
assert.equal(getMetaContent('property', 'og:url'), `${identity.origin}/`)
assert.equal(getMetaContent('property', 'og:image'), socialImageUrl)
assert.equal(getMetaContent('property', 'og:image:secure_url'), socialImageUrl)
assert.equal(getMetaContent('property', 'og:image:alt'), socialImageAlt)
assert.equal(
  getMetaContent('property', 'og:image:type'),
  identity.socialImage.type
)
assert.equal(
  getMetaContent('property', 'og:image:width'),
  String(identity.socialImage.width)
)
assert.equal(
  getMetaContent('property', 'og:image:height'),
  String(identity.socialImage.height)
)
assert.equal(getMetaContent('name', 'twitter:site'), identity.social.account)
assert.equal(getMetaContent('name', 'twitter:title'), expectedTitle)
assert.equal(getMetaContent('name', 'twitter:description'), home.description)
assert.equal(getMetaContent('name', 'twitter:image'), socialImageUrl)
assert.equal(getMetaContent('name', 'twitter:image:alt'), socialImageAlt)

const siteScript = html.match(
  /<script\b[^>]*id=["']nexlane-site-structured-data["'][^>]*>([\s\S]*?)<\/script>/i
)
assert.ok(siteScript)
const organizationLogoUrl = `${identity.origin}${identity.organization.logo.path}`
assert.deepEqual(JSON.parse(siteScript[1]), {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${identity.origin}/#organization`,
      name: identity.brand,
      url: `${identity.origin}/`,
      logo: {
        '@type': 'ImageObject',
        url: organizationLogoUrl,
        contentUrl: organizationLogoUrl,
        width: identity.organization.logo.width,
        height: identity.organization.logo.height,
      },
      description: identity.organization.description,
      sameAs: [identity.social.profile],
    },
    {
      '@type': 'WebSite',
      '@id': `${identity.origin}/#website`,
      url: `${identity.origin}/`,
      name: identity.brand,
      alternateName: identity.organization.alternateNames,
      inLanguage: identity.language,
      publisher: { '@id': `${identity.origin}/#organization` },
    },
  ],
})

console.log(
  'Verified static HTML SEO against the shared site identity and page manifests.'
)
