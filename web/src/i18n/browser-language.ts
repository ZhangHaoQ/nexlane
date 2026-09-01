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
import { matchInterfaceLanguage, type InterfaceLanguageCode } from './languages'

export const INTERFACE_LANGUAGE_STORAGE_KEY = 'i18nextLng'

type LanguageStorageReader = {
  getItem: (key: string) => string | null
}

type LanguageStorageWriter = {
  setItem: (key: string, value: string) => void
}

export function resolveInterfaceLanguagePreference(
  storedLanguage: string | null | undefined,
  browserLanguages: readonly string[]
): InterfaceLanguageCode {
  for (const candidate of [storedLanguage, ...browserLanguages]) {
    const matchedLanguage = matchInterfaceLanguage(candidate)
    if (matchedLanguage) return matchedLanguage
  }

  return 'en'
}

export function readStoredInterfaceLanguage(
  storage: LanguageStorageReader | null | undefined
): string | null {
  try {
    return storage?.getItem(INTERFACE_LANGUAGE_STORAGE_KEY) ?? null
  } catch {
    return null
  }
}

export function writeStoredInterfaceLanguage(
  storage: LanguageStorageWriter | null | undefined,
  language: InterfaceLanguageCode
): boolean {
  try {
    if (!storage) return false
    storage.setItem(INTERFACE_LANGUAGE_STORAGE_KEY, language)
    return true
  } catch {
    return false
  }
}

function getBrowserLanguageCandidates(): readonly string[] {
  if (typeof navigator === 'undefined') return []
  if (navigator.languages?.length) return navigator.languages
  return navigator.language ? [navigator.language] : []
}

function getBrowserLanguageStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function detectBrowserInterfaceLanguage(): InterfaceLanguageCode {
  const storedLanguage = readStoredInterfaceLanguage(
    getBrowserLanguageStorage()
  )

  return resolveInterfaceLanguagePreference(
    storedLanguage,
    getBrowserLanguageCandidates()
  )
}

export function persistBrowserInterfaceLanguage(
  language: InterfaceLanguageCode
): boolean {
  return writeStoredInterfaceLanguage(getBrowserLanguageStorage(), language)
}
