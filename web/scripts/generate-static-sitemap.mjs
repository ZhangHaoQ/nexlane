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
import fs from 'node:fs/promises'
import path from 'node:path'

const SOURCE_PATH = path.resolve('src/lib/seo-public-pages.json')
const SITE_IDENTITY_PATH = path.resolve('src/lib/site-identity.json')
const OUTPUT_PATH = path.resolve('public/sitemap.xml')
const checkOnly = process.argv.includes('--check')

const pages = JSON.parse(await fs.readFile(SOURCE_PATH, 'utf8'))
const siteIdentity = JSON.parse(await fs.readFile(SITE_IDENTITY_PATH, 'utf8'))
const siteOrigin = siteIdentity.origin
if (!/^https:\/\/[^/]+$/.test(siteOrigin)) {
  throw new Error(
    'site-identity.json must provide an HTTPS origin without a trailing slash.'
  )
}
const entries = Object.entries(pages)
  .filter(([, page]) => page.indexable)
  .sort(
    ([leftPath, left], [rightPath, right]) =>
      left.sitemap.order - right.sitemap.order ||
      leftPath.localeCompare(rightPath)
  )

const lines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
]
for (const [pagePath, page] of entries) {
  lines.push(
    '  <url>',
    `    <loc>${siteOrigin}${pagePath}</loc>`,
    `    <changefreq>${page.sitemap.changeFrequency}</changefreq>`,
    `    <priority>${page.sitemap.priority}</priority>`,
    '  </url>'
  )
}
lines.push('</urlset>', '')
const generated = lines.join('\n')

if (checkOnly) {
  const current = await fs.readFile(OUTPUT_PATH, 'utf8')
  if (current !== generated) {
    console.error(
      'public/sitemap.xml is stale. Run `pnpm run seo:sitemap` and commit the result.'
    )
    process.exitCode = 1
  } else {
    console.log('Verified public/sitemap.xml against the shared SEO manifest.')
  }
} else {
  await fs.writeFile(OUTPUT_PATH, generated, 'utf8')
  console.log(`Generated ${path.relative(process.cwd(), OUTPUT_PATH)}.`)
}
