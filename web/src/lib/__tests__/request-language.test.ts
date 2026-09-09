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

import i18n from 'i18next'

import { requestBootstrapJson } from '../bootstrap-http'
import { api } from '../http-client'

test('API requests always request English errors regardless of interface language', async () => {
  await i18n.init({ lng: 'en', resources: {} })
  const adapter = api.defaults.adapter
  const languages: unknown[] = []
  api.defaults.adapter = async (config) => {
    languages.push(config.headers.get('Accept-Language'))
    return {
      data: { success: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }
  }
  try {
    for (const lang of ['en', 'fr', 'zhCN', 'zhTW', 'en']) {
      await i18n.changeLanguage(lang)
      await api.post('/api/user/login', { username: 'fixture' })
    }
    assert.deepEqual(languages, ['en', 'en', 'en', 'en', 'en'])
  } finally {
    api.defaults.adapter = adapter
    await i18n.changeLanguage('en')
  }
})

test('bootstrap requests always request English', async () => {
  const previousLanguage = i18n.language
  const languages: (string | null)[] = []
  try {
    for (const language of ['en', 'zhTW']) {
      await i18n.changeLanguage(language)
      await requestBootstrapJson('/api/status', {}, async (_input, init) => {
        languages.push(new Headers(init?.headers).get('Accept-Language'))
        return new Response('{}')
      })
    }
    assert.deepEqual(languages, ['en', 'en'])
  } finally {
    await i18n.changeLanguage(previousLanguage || 'en')
  }
})
