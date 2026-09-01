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
export function shouldFocusPublicRouteMainContent(
  pathChanged: boolean
): boolean {
  return pathChanged
}

export function focusPublicRouteMainContent(
  documentRef: Document = document
): boolean {
  const publicHeader = documentRef.querySelector('[data-public-header]')
  const mainContent = documentRef.querySelector<HTMLElement>('#main-content')
  if (!publicHeader || !mainContent) return false

  mainContent.focus({ preventScroll: true })
  return documentRef.activeElement === mainContent
}
