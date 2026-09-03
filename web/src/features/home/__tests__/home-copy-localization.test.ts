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
import { readFileSync, readdirSync } from 'node:fs'
import { describe, test } from 'node:test'

import {
  HOME_FAQ_ITEMS,
  HOME_USE_CASE_ITEMS,
  HOME_WORKFLOW_ITEMS,
} from '../../../lib/home-structured-data'

const LANGUAGES = ['en', 'zh', 'zh-TW', 'fr', 'ru', 'ja', 'vi'] as const
const TRANSLATION_CALL = /\bt\(\s*(["'`])([\s\S]*?)\1/g

function getHomeCopyKeys() {
  const componentsDirectory = new URL('../components/', import.meta.url)
  const keys = new Set<string>()

  function collect(directory: URL) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const entryUrl = new URL(entry.name, directory)
      if (entry.isDirectory()) {
        collect(new URL(`${entry.name}/`, directory))
        continue
      }
      if (!entry.name.endsWith('.tsx')) continue

      const source = readFileSync(entryUrl, 'utf8')
      for (const match of source.matchAll(TRANSLATION_CALL)) {
        const key = match[2].replaceAll(/\s+/g, ' ')
        if (!key.includes('${') && !key.includes('\\')) keys.add(key)
      }
    }
  }

  collect(componentsDirectory)
  for (const item of HOME_FAQ_ITEMS) {
    keys.add(item.question)
    keys.add(item.answer)
  }
  for (const item of HOME_USE_CASE_ITEMS) {
    keys.add(item.title)
    keys.add(item.description)
  }
  for (const item of HOME_WORKFLOW_ITEMS) {
    keys.add(item.title)
    keys.add(item.description)
  }
  return [...keys]
}

describe('home marketing copy localization', () => {
  test('keeps the built-in homepage on the selected interface language', () => {
    const source = readFileSync(
      new URL('../index.tsx', import.meta.url),
      'utf8'
    )
    const translationSource = readFileSync(
      new URL('../use-home-translation.ts', import.meta.url),
      'utf8'
    )

    assert.doesNotMatch(source, /translationLanguage/)
    assert.doesNotMatch(source, /showLanguageSwitcher:\s*false/)
    assert.doesNotMatch(translationSource, /getFixedT/)
  })

  test('keeps the workflow connected to its three product actions', () => {
    assert.deepEqual(
      HOME_WORKFLOW_ITEMS.map((item) => item.href),
      ['/pricing', '/keys', '/docs']
    )
  })

  test('keeps every literal section string in every interface language', () => {
    const keys = getHomeCopyKeys()

    assert.ok(keys.length > 70, 'expected the complete home marketing copy')
    for (const language of LANGUAGES) {
      const translations = JSON.parse(
        readFileSync(
          new URL(`../../../i18n/locales/${language}.json`, import.meta.url),
          'utf8'
        )
      ).translation as Record<string, string>

      for (const key of keys) {
        assert.ok(key in translations, `${language} is missing ${key}`)
      }
    }
  })
})
