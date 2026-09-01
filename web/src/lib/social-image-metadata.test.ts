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
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'

import { resolveSeoMetadata, SOCIAL_IMAGE_METADATA } from '@/lib/seo'
import {
  SITE_BRAND,
  SITE_LOCALE,
  SITE_SOCIAL_ACCOUNT,
  SITE_SOCIAL_IMAGE_PATH,
} from '@/lib/site-identity'

const INDEXABLE_PUBLIC_PATHS = [
  '/',
  '/pricing',
  '/rankings',
  '/about',
  '/docs',
  '/roleplay-ai-api',
  '/character-chat-api',
  '/ai-companion-api',
] as const

describe('social image metadata', () => {
  test('matches the compact physical JPEG', () => {
    const image = readFileSync(
      new URL(`../../public${SITE_SOCIAL_IMAGE_PATH}`, import.meta.url)
    )
    const sourcePng = readFileSync(
      new URL('../../public/lakelm-social-card.png', import.meta.url)
    )
    const startOfFrameMarkers = new Set([
      0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce,
      0xcf,
    ])
    let offset = 2
    let dimensions: { width: number; height: number } | undefined

    assert.equal(image.readUInt16BE(0), 0xffd8)

    while (offset < image.length) {
      while (image[offset] === 0xff) offset += 1

      const marker = image[offset]
      offset += 1

      if (marker === 0xd9 || marker === 0xda) break
      if (marker >= 0xd0 && marker <= 0xd7) continue

      const segmentLength = image.readUInt16BE(offset)
      if (startOfFrameMarkers.has(marker)) {
        dimensions = {
          height: image.readUInt16BE(offset + 3),
          width: image.readUInt16BE(offset + 5),
        }
        break
      }
      offset += segmentLength
    }

    assert.deepEqual(dimensions, {
      width: SOCIAL_IMAGE_METADATA.width,
      height: SOCIAL_IMAGE_METADATA.height,
    })
    assert.equal(SOCIAL_IMAGE_METADATA.type, 'image/jpeg')
    assert.ok(image.byteLength < sourcePng.byteLength * 0.25)
  })

  test('keeps the static HTML fallback aligned', () => {
    const html = readFileSync(
      new URL('../../index.html', import.meta.url),
      'utf8'
    )
    const normalizedHtml = html.replaceAll(/\s+/g, ' ')

    assert.ok(
      normalizedHtml.includes(
        `<meta property="og:image" content="${SOCIAL_IMAGE_METADATA.url}" />`
      )
    )
    assert.ok(
      normalizedHtml.includes(
        `<meta property="og:image:type" content="${SOCIAL_IMAGE_METADATA.type}" />`
      )
    )
    assert.ok(
      normalizedHtml.includes(
        `<meta property="og:image:width" content="${SOCIAL_IMAGE_METADATA.width}" />`
      )
    )
    assert.ok(
      normalizedHtml.includes(
        `<meta property="og:image:height" content="${SOCIAL_IMAGE_METADATA.height}" />`
      )
    )
  })

  test('stays complete across every indexable public page', () => {
    for (const path of INDEXABLE_PUBLIC_PATHS) {
      const metadata = resolveSeoMetadata(path)

      assert.equal(metadata.indexable, true)
      assert.equal(metadata.image, SOCIAL_IMAGE_METADATA.url)
      assert.equal(metadata.imageType, SOCIAL_IMAGE_METADATA.type)
      assert.equal(metadata.imageWidth, SOCIAL_IMAGE_METADATA.width)
      assert.equal(metadata.imageHeight, SOCIAL_IMAGE_METADATA.height)
      assert.equal(metadata.locale, SITE_LOCALE)
      assert.equal(metadata.socialAccount, SITE_SOCIAL_ACCOUNT)
      assert.ok(metadata.imageAlt.includes(SITE_BRAND))
    }
  })
})
