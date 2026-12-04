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

import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

import i18n, { changeInterfaceLanguage, i18nReady } from '../config'
import { setUserInterfaceLanguage } from '../user-language-preference'

test('latest language selection wins and account writes remain ordered', async () => {
  await i18nReady
  const previousLanguage = i18n.language
  const previousAuth = useAuthStore.getState().auth
  const previousAdapter = api.defaults.adapter
  try {
    const older = changeInterfaceLanguage('zh')
    const latest = changeInterfaceLanguage('en')
    assert.equal(await older, false)
    assert.equal(await latest, true)
    assert.equal(i18n.language, 'en')

    useAuthStore.getState().auth.setUser({
      id: 101,
      username: 'qa',
      role: 1,
      setting: '{"other":true}',
    })
    let release: () => void = () => undefined
    let started: () => void = () => undefined
    const pending = new Promise<void>((resolve) => {
      release = resolve
    })
    const requested = new Promise<void>((resolve) => {
      started = resolve
    })
    const writes: string[] = []
    api.defaults.adapter = async (config) => {
      const language = JSON.parse(config.data).language
      writes.push(language)
      if (writes.length === 1) {
        started()
        await pending
      }
      return {
        config,
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: {},
      }
    }
    const first = setUserInterfaceLanguage('zh')
    await requested
    const second = setUserInterfaceLanguage('en')
    release()
    await Promise.all([first, second])
    assert.deepEqual(writes, ['zh', 'en'])
    assert.equal(i18n.language, 'en')
    assert.deepEqual(
      JSON.parse(useAuthStore.getState().auth.user?.setting as string),
      { other: true, language: 'en' }
    )

    api.defaults.adapter = async (config) => ({
      config,
      data: { success: false },
      status: 200,
      statusText: 'OK',
      headers: {},
    })
    await assert.rejects(
      setUserInterfaceLanguage('zh'),
      /Failed to update settings/
    )
    assert.equal(i18n.language, 'zh')
    assert.equal(
      JSON.parse(useAuthStore.getState().auth.user?.setting as string).language,
      'en'
    )

    api.defaults.adapter = async (config) => ({
      config,
      data: { success: true },
      status: 200,
      statusText: 'OK',
      headers: {},
    })
    assert.equal(await setUserInterfaceLanguage('en'), true)
  } finally {
    api.defaults.adapter = previousAdapter
    useAuthStore.setState({ auth: previousAuth })
    await changeInterfaceLanguage(previousLanguage)
  }
})
