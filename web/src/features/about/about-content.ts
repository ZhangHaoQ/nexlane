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
const LEGACY_NEXLANE_ABOUT_MARKERS = [
  'LakeLM gives developers one API for accessing the AI models they need.',
  'Why developers choose LakeLM',
  'Competitive pricing that makes every budget go further',
  'LakeLM does not retain prompts or model responses',
] as const

/**
 * The production database may still contain the short, pre-redesign About
 * fragment. It was intended as temporary copy and has no layout system, so it
 * must not override the richer built-in Nexlane page.
 */
export function isLegacyNexlaneAboutContent(content: string): boolean {
  return LEGACY_NEXLANE_ABOUT_MARKERS.every((marker) =>
    content.includes(marker)
  )
}

export function hasContentHeading(
  content: string,
  mode: 'html' | 'markdown'
): boolean {
  if (mode === 'html') {
    return /<h1(?:\s[^>]*)?>/i.test(content)
  }

  return /^\s{0,3}#(?:[\t ]+|$)/m.test(content)
}
