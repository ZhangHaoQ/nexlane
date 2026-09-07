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
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

import i18n, { changeInterfaceLanguage } from './config'
import { normalizeInterfaceLanguage } from './languages'

// Both language controls share this queue so late account writes cannot win.
let preferenceSave: Promise<unknown> = Promise.resolve()

export async function setUserInterfaceLanguage(
  language: string
): Promise<boolean> {
  const userId = useAuthStore.getState().auth.user?.id
  if (!(await changeInterfaceLanguage(language))) return false
  const normalized = normalizeInterfaceLanguage(language)
  if (!userId) return true

  const save = preferenceSave
    .catch(() => undefined)
    .then(async () => {
      if (
        useAuthStore.getState().auth.user?.id !== userId ||
        i18n.language !== normalized
      ) {
        return false
      }
      const response = await api.put(
        '/api/user/self',
        { language: normalized },
        {
          skipBusinessError: true,
          skipErrorHandler: true,
        }
      )
      if (!response.data?.success) throw new Error('Failed to update settings')
      const { auth } = useAuthStore.getState()
      if (auth.user?.id !== userId || i18n.language !== normalized) return false
      let setting = auth.user.setting
      if (typeof setting === 'string') {
        try {
          setting = JSON.parse(setting)
        } catch {
          setting = {}
        }
      }
      auth.setUser({
        ...auth.user,
        setting: JSON.stringify({
          ...(setting as Record<string, unknown>),
          language: normalized,
        }),
      })
      return true
    })
  preferenceSave = save
  return save
}
