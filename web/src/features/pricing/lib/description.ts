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

/**
 * A model description is plain text, or a JSON object keyed by language
 * ({"zh": "...", "en": "..."}) so the catalog can show it in the visitor's
 * language. Chinese locales read "zh"; every other locale reads "en". A
 * missing language falls back to the other one; plain text is shown as is.
 */
export function localizeDescription(
  raw: string | undefined,
  language: string
): string | undefined {
  const text = raw?.trim()
  if (!text?.startsWith('{')) return raw
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return raw
  }
  if (!parsed || typeof parsed !== 'object') return raw
  const byLanguage = parsed as Record<string, unknown>
  const pick = (key: string) =>
    typeof byLanguage[key] === 'string' ? (byLanguage[key] as string) : ''
  const [first, second] = language.toLowerCase().startsWith('zh')
    ? ['zh', 'en']
    : ['en', 'zh']
  return pick(first) || pick(second) || raw
}
