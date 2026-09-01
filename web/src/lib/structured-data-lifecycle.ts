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
export function shouldReplaceStructuredData(
  existingText: string | null | undefined,
  preserveExisting: boolean
): boolean {
  return !preserveExisting || !existingText?.trim()
}

export function syncStructuredDataElement(
  document: Document,
  id: string,
  serialized: string | null,
  preserveExisting: boolean
): HTMLScriptElement | null {
  const existing =
    [...document.head.querySelectorAll<HTMLScriptElement>('script[id]')].find(
      (element) => element.id === id
    ) ?? null

  if (serialized === null) {
    existing?.remove()
    return null
  }

  const element = existing ?? document.createElement('script')
  if (!existing) {
    element.id = id
    element.type = 'application/ld+json'
    document.head.appendChild(element)
  }

  if (shouldReplaceStructuredData(element.textContent, preserveExisting)) {
    element.textContent = serialized
  }

  return element
}
