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

const FAVICON_PATH = '/favicon.ico'
const FAVICON_SOURCE_PATH = './public/favicon.ico'
const FAVICON_SIZE = 256

describe('search favicon metadata', () => {
  test('uses a square ICO that remains legible across search surfaces', () => {
    const icon = readFileSync(
      new URL('../../public/favicon.ico', import.meta.url)
    )
    const width = icon[6] === 0 ? 256 : icon[6]
    const height = icon[7] === 0 ? 256 : icon[7]

    assert.equal(icon.readUInt16LE(0), 0)
    assert.equal(icon.readUInt16LE(2), 1)
    assert.ok(icon.readUInt16LE(4) >= 1)
    assert.equal(width, FAVICON_SIZE)
    assert.equal(height, FAVICON_SIZE)
    assert.ok(width > 48)
  })

  test('keeps one explicit Rsbuild favicon source', () => {
    const html = readFileSync(
      new URL('../../index.html', import.meta.url),
      'utf8'
    )
    const config = readFileSync(
      new URL('../../rsbuild.config.ts', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(html, /<link\b[^>]*\brel=["']icon["'][^>]*>/i)
    assert.ok(
      config.includes(`favicon: '${FAVICON_SOURCE_PATH}'`),
      FAVICON_PATH
    )
  })
})
