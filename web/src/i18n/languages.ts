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
export const INTERFACE_LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ru', label: 'Русский' },
  { code: 'ja', label: '日本語' },
  { code: 'vi', label: 'Tiếng Việt' },
  // Chinese is available by explicit choice, always after other languages.
  { code: 'zh', label: '简体中文' },
  { code: 'zhTW', label: '繁體中文' },
] as const

export type InterfaceLanguageCode =
  (typeof INTERFACE_LANGUAGE_OPTIONS)[number]['code']

export function matchInterfaceLanguage(
  value?: string | null
): InterfaceLanguageCode | null {
  if (!value) return null

  const normalized = value.trim().replaceAll('_', '-').toLowerCase()
  if (!normalized) return null

  if (/^zh(?:tw|-(?:tw|hk|mo|hant)(?:-|$))/.test(normalized)) return 'zhTW'
  if (/^zh(?:cn|-(?:cn|sg|hans)(?:-|$)|$)/.test(normalized)) return 'zh'

  const baseLanguage = normalized.split('-')[0]
  const matchedLanguage = INTERFACE_LANGUAGE_OPTIONS.find(
    (language) => language.code === baseLanguage
  )
  return matchedLanguage?.code ?? null
}

export function normalizeInterfaceLanguage(
  value?: string | null
): InterfaceLanguageCode {
  return matchInterfaceLanguage(value) ?? 'en'
}

/** Normalize stored or browser locale values to a supported interface language. */
export function convertDetectedLanguage(value: string): string {
  return normalizeInterfaceLanguage(value)
}

/** Return a supported locale for date and number formatting. */
export function toIntlLocale(value?: Intl.LocalesArgument | null): string {
  const candidate = Array.isArray(value) ? value[0] : value
  if (!candidate || !matchInterfaceLanguage(candidate)) return 'en'
  if (candidate === 'zhTW') return 'zh-TW'
  if (candidate === 'zhCN') return 'zh-CN'
  try {
    return Intl.getCanonicalLocales(candidate)[0] ?? 'en'
  } catch {
    return normalizeInterfaceLanguage(candidate)
  }
}
