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

import { resolveSeoMetadata } from '@/lib/seo'

const FORMERLY_DISALLOWED_APP_PATHS = [
  '/dashboard',
  '/channels',
  '/keys',
  '/profile',
  '/wallet',
  '/system-settings',
  '/usage-logs',
  '/sign-in',
  '/sign-up',
] as const

describe('robots crawl and indexing policy', () => {
  test('allows crawlers to read page-level noindex directives', () => {
    const robots = readFileSync(
      new URL('../../public/robots.txt', import.meta.url),
      'utf8'
    )

    assert.match(robots, /^User-agent: \*$/m)
    assert.match(robots, /^Allow: \/$/m)
    assert.doesNotMatch(robots, /^Disallow:\s*\S+/m)
    assert.match(robots, /^Sitemap: https:\/\/nexlanerouter\.ai\/sitemap\.xml$/m)
  })

  test('keeps every formerly blocked app page out of the index', () => {
    for (const path of FORMERLY_DISALLOWED_APP_PATHS) {
      const metadata = resolveSeoMetadata(path)

      assert.equal(metadata.indexable, false, path)
      assert.equal(metadata.robots, 'noindex, nofollow', path)
    }
  })
})
