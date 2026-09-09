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
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next/initReactI18next'

import {
  detectBrowserInterfaceLanguage,
  persistBrowserInterfaceLanguage,
} from './browser-language'
import en from './en-runtime.json'
import englishErrorKeys from './english-errors.json'
import {
  normalizeInterfaceLanguage,
  type InterfaceLanguageCode,
} from './languages'

type LocaleResource = { translation: Record<string, string> }
type LocaleModule = { default: LocaleResource }

const localeLoaders: Partial<
  Record<InterfaceLanguageCode, () => Promise<LocaleModule>>
> = {
  fr: () => import('./locales/fr.json'),
  ru: () => import('./locales/ru.json'),
  ja: () => import('./locales/ja.json'),
  vi: () => import('./locales/vi.json'),
  zh: () => import('./locales/zh.json'),
  zhTW: () => import('./locales/zh-TW.json'),
}

const languageLoads = new Map<string, Promise<void>>()
let languageRequest = 0

export const resources = { en } as const

// Error copy is an English product contract, independent of UI language.
// Keep the same keys for validation, toast and inline errors so interpolation
// remains intact while ordinary page copy follows the selected language.
const englishErrors = Object.fromEntries(
  englishErrorKeys.map((key) => [
    key,
    (en.translation as Record<string, string>)[key] ?? key,
  ])
)

async function ensureLanguageResource(
  language: string
): Promise<InterfaceLanguageCode> {
  const normalized = normalizeInterfaceLanguage(language)
  if (
    normalized === 'en' ||
    i18n.hasResourceBundle(normalized, 'translation')
  ) {
    return normalized
  }

  const existingLoad = languageLoads.get(normalized)
  if (existingLoad) {
    await existingLoad
    return normalized
  }

  const loader = localeLoaders[normalized]
  if (!loader) return 'en'

  const load = loader().then((module) => {
    i18n.addResourceBundle(
      normalized,
      'translation',
      { ...module.default.translation, ...englishErrors },
      true,
      true
    )
  })
  languageLoads.set(normalized, load)

  try {
    await load
  } finally {
    languageLoads.delete(normalized)
  }

  return normalized
}

export async function changeInterfaceLanguage(language: string) {
  const request = ++languageRequest
  let normalized: InterfaceLanguageCode
  try {
    normalized = await ensureLanguageResource(language)
  } catch (error) {
    if (request !== languageRequest) return false
    throw error
  }
  if (request !== languageRequest) return false
  await i18n.changeLanguage(normalized)
  if (request !== languageRequest) return false
  persistBrowserInterfaceLanguage(normalized)
  return true
}

const initialization = i18n.use(initReactI18next).init({
  lng: detectBrowserInterfaceLanguage(),
  resources,
  partialBundledLanguages: true,
  fallbackLng: 'en',
  supportedLngs: ['en', 'fr', 'ru', 'ja', 'vi', 'zh', 'zhTW'],
  load: 'currentOnly',
  nsSeparator: false, // Allow literal colons in keys (e.g., URLs, labels)
  debug: import.meta.env.DEV,
  interpolation: {
    escapeValue: false, // not needed for react as it escapes by default
  },
})

export const i18nReady = initialization.then(async () => {
  const detectedLanguage = normalizeInterfaceLanguage(
    i18n.language || i18n.resolvedLanguage
  )

  try {
    await changeInterfaceLanguage(detectedLanguage)
  } catch (error) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn('Failed to load the detected interface language:', error)
    }
    await i18n.changeLanguage('en')
    persistBrowserInterfaceLanguage('en')
  }
})

export default i18n
