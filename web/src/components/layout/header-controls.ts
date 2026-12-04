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
 * Shared look for the header's icon controls (language, theme, notices,
 * settings): muted icons in one rounded pill, so public and console headers
 * read the same. Deferred placeholders use these too, so nothing shifts when
 * the real control loads.
 */
export const HEADER_CONTROL_GROUP_CLASS =
  'bg-muted/40 border-border/60 flex items-center gap-0.5 rounded-full border p-0.5'

export const HEADER_ICON_BUTTON_CLASS =
  'text-muted-foreground hover:text-foreground hover:bg-background data-[popup-open]:bg-background data-[popup-open]:text-foreground size-10 rounded-full sm:size-8'

export const HEADER_ICON_CLASS = 'size-4'
