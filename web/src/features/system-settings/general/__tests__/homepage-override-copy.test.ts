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

import english from '../../../../i18n/locales/en.json'
import french from '../../../../i18n/locales/fr.json'
import japanese from '../../../../i18n/locales/ja.json'
import russian from '../../../../i18n/locales/ru.json'
import vietnamese from '../../../../i18n/locales/vi.json'
import traditionalChinese from '../../../../i18n/locales/zh-TW.json'
import simplifiedChinese from '../../../../i18n/locales/zh.json'

const source = readFileSync(
  new URL('../system-info-section.tsx', import.meta.url),
  'utf8'
)

const label = 'Custom homepage override (advanced)'
const title = 'Full-page override'
const warning =
  'Leave this empty to use the built-in LakeLM homepage. Adding Markdown, HTML, or a URL completely replaces the built-in homepage, including its sections and structured data.'
const format = 'Accepts Markdown, HTML, or a complete URL.'

const catalogs = [
  english,
  simplifiedChinese,
  traditionalChinese,
  french,
  japanese,
  russian,
  vietnamese,
]

describe('custom homepage override copy', () => {
  test('identifies the setting as an advanced full-page override', () => {
    for (const key of [label, title, warning, format]) {
      assert.ok(source.includes(key), key)
    }

    assert.doesNotMatch(
      source,
      /Content displayed on the home page \(supports Markdown\)/
    )
  })

  test('localizes the override warning in every interface language', () => {
    for (const catalog of catalogs) {
      const translations = catalog.translation as Record<string, string>
      for (const key of [label, title, warning, format]) {
        assert.equal(typeof translations[key], 'string', key)
        assert.ok(translations[key].trim().length > 0, key)
      }
    }
  })
})
