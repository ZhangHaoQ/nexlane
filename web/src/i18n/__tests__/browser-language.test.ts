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
import { describe, test } from 'node:test'

import {
  INTERFACE_LANGUAGE_STORAGE_KEY,
  readStoredInterfaceLanguage,
  resolveInterfaceLanguagePreference,
  writeStoredInterfaceLanguage,
} from '../browser-language'
import {
  INTERFACE_LANGUAGE_OPTIONS,
  matchInterfaceLanguage,
  normalizeInterfaceLanguage,
  toIntlLocale,
} from '../languages'

describe('browser interface language preference', () => {
  test('prefers a stored language over browser languages', () => {
    assert.equal(
      resolveInterfaceLanguagePreference('fr-FR', ['ja-JP', 'en-US']),
      'fr'
    )
  })

  test('defaults to English even when the browser prefers Chinese', () => {
    assert.equal(
      resolveInterfaceLanguagePreference(null, ['zh-CN', 'zh-Hant-HK']),
      'en'
    )
  })

  test('normalizes supported regions and both Chinese variants', () => {
    assert.equal(matchInterfaceLanguage('en-GB'), 'en')
    assert.equal(matchInterfaceLanguage('ru-RU'), 'ru')
    assert.equal(matchInterfaceLanguage('ja-JP'), 'ja')
    assert.equal(matchInterfaceLanguage('vi-VN'), 'vi')
    assert.equal(matchInterfaceLanguage('zh-Hans-CN'), 'zh')
    assert.equal(matchInterfaceLanguage('zh-hant-hk'), 'zhTW')
    assert.equal(matchInterfaceLanguage('zhTW'), 'zhTW')
  })

  test('falls back to English when no supported preference exists', () => {
    assert.equal(resolveInterfaceLanguagePreference('de-DE', ['es-MX']), 'en')
    assert.equal(normalizeInterfaceLanguage('unsupported'), 'en')
    assert.equal(resolveInterfaceLanguagePreference('zhCN', ['zh-CN']), 'zh')
    assert.equal(resolveInterfaceLanguagePreference('zhTW', ['en-US']), 'zhTW')
  })

  test('contains unavailable browser storage', () => {
    const unavailableStorage = {
      getItem: () => {
        throw new Error('Storage blocked')
      },
      setItem: () => {
        throw new Error('Storage blocked')
      },
    }

    assert.equal(readStoredInterfaceLanguage(unavailableStorage), null)
    assert.equal(writeStoredInterfaceLanguage(unavailableStorage, 'en'), false)
  })

  test('persists the normalized language under the existing key', () => {
    const values = new Map<string, string>()
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    }

    assert.equal(writeStoredInterfaceLanguage(storage, 'fr'), true)
    assert.equal(values.get(INTERFACE_LANGUAGE_STORAGE_KEY), 'fr')
    assert.equal(readStoredInterfaceLanguage(storage), 'fr')
  })
})

test('explicit Chinese formatting preferences are respected; missing preferences use English', () => {
  assert.equal(toIntlLocale('zh-CN'), 'zh-CN')
  assert.equal(toIntlLocale(['zh-TW', 'fr']), 'zh-TW')
  assert.equal(toIntlLocale(undefined), 'en')
  assert.equal(toIntlLocale('fr-FR'), 'fr-FR')
})

test('English is first and both Chinese languages remain last in every menu', () => {
  assert.deepEqual(
    INTERFACE_LANGUAGE_OPTIONS.slice(-2).map((option) => option.code),
    ['zh', 'zhTW']
  )
  assert.equal(INTERFACE_LANGUAGE_OPTIONS[0].code, 'en')
})
