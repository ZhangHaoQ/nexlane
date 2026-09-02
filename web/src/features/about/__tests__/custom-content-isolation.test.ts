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

import { hasContentHeading } from '../about-content'

describe('custom About content isolation', () => {
  test('keeps the built-in About experience consistently English', () => {
    const source = readFileSync(
      new URL('../index.tsx', import.meta.url),
      'utf8'
    )

    assert.match(source, /ABOUT_MARKETING_LANGUAGE = 'en'/)
    assert.match(source, /translationLanguage: ABOUT_MARKETING_LANGUAGE/)
    assert.match(source, /i18n\.getFixedT\(ABOUT_MARKETING_LANGUAGE\)/)
  })

  test('keeps administrator HTML styles inside the isolated renderer', () => {
    const source = readFileSync(
      new URL('../index.tsx', import.meta.url),
      'utf8'
    )

    assert.match(source, /htmlVariant='isolated'/)
    assert.match(
      source,
      /isolatedClassName='prose prose-neutral dark:prose-invert max-w-none'/
    )
  })

  test('detects HTML and Markdown headings before adding a fallback heading', () => {
    assert.equal(
      hasContentHeading('<article><h1>Our story</h1></article>', 'html'),
      true
    )
    assert.equal(
      hasContentHeading('<article><h2>Our story</h2></article>', 'html'),
      false
    )
    assert.equal(hasContentHeading('# Our story\n\nDetails', 'markdown'), true)
    assert.equal(
      hasContentHeading('## Our story\n\nDetails', 'markdown'),
      false
    )
  })
})
