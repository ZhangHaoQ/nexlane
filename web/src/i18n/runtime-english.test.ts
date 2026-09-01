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

import { createInstance } from 'i18next'

import runtimeEnglish from './en-runtime.json'
import canonicalEnglish from './locales/en.json'

describe('runtime English translations', () => {
  test('contains exactly the non-identity canonical overrides', () => {
    const expected = Object.fromEntries(
      Object.entries(canonicalEnglish.translation).filter(
        ([key, value]) => key !== value
      )
    )

    assert.deepEqual(runtimeEnglish.translation, expected)
    assert.ok(Object.keys(expected).length > 0)
    assert.ok(Object.keys(expected).length < 100)
  })

  test('keeps the runtime resource substantially smaller than the catalog', () => {
    const canonicalBytes = readFileSync(
      new URL('./locales/en.json', import.meta.url)
    ).byteLength
    const runtimeBytes = readFileSync(
      new URL('./en-runtime.json', import.meta.url)
    ).byteLength

    assert.ok(runtimeBytes < canonicalBytes / 20)
  })

  test('uses English keys as the default copy while preserving overrides', async () => {
    const instance = createInstance()
    await instance.init({
      fallbackLng: 'en',
      lng: 'en',
      nsSeparator: false,
      resources: { en: runtimeEnglish },
    })

    assert.equal(
      instance.t('Compare models for {{product}}', { product: 'roleplay' }),
      'Compare models for roleplay'
    )
    assert.equal(instance.t('1 Hour'), '1H')
    assert.equal(
      instance.t('auth.resetPasswordConfirm.backToLogin'),
      'Return to login'
    )
  })
})
