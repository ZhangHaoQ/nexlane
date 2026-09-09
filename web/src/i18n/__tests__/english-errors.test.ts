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
import { test } from 'node:test'

import i18n, { changeInterfaceLanguage, i18nReady } from '../config'
import englishErrorKeys from '../english-errors.json'

test('Chinese page copy loads while errors and validation stay English', async () => {
  await i18nReady
  const previousLanguage = i18n.language
  try {
    for (const language of ['zh', 'zhTW']) {
      await changeInterfaceLanguage(language)
      assert.equal(i18n.language, language)
      assert.notEqual(i18n.t('Sign in'), 'Sign in')
      for (const key of englishErrorKeys) {
        assert.equal(i18n.t(key), i18n.t(key, { lng: 'en' }), key)
      }
      assert.equal(
        i18n.t('Channel name is required'),
        'Channel name is required'
      )
      assert.equal(i18n.t('Request failed'), 'Request failed')
    }
  } finally {
    await changeInterfaceLanguage(previousLanguage)
  }
})
