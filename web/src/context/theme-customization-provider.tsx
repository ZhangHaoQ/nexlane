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
import { useMemo, useSyncExternalStore } from 'react'

import {
  DEFAULT_THEME_CUSTOMIZATION,
  type ContentLayout,
  type ThemeCustomization,
  type ThemeFont,
  type ThemePreset,
  type ThemeRadius,
  type ThemeScale,
} from '@/lib/theme-customization-core'
import {
  applyThemeCustomization,
  persistThemeCustomization,
  readThemeCustomization,
} from '@/lib/theme-customization-runtime'

type ThemeCustomizationState = {
  defaults: ThemeCustomization
  customization: ThemeCustomization
  setPreset: (preset: ThemePreset) => void
  setFont: (font: ThemeFont) => void
  setRadius: (radius: ThemeRadius) => void
  setScale: (scale: ThemeScale) => void
  setContentLayout: (contentLayout: ContentLayout) => void
  resetCustomization: () => void
}

let customization = readThemeCustomization()
const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot(): ThemeCustomization {
  return customization
}

function updateCustomization(next: ThemeCustomization): void {
  customization = next
  applyThemeCustomization(next)
  persistThemeCustomization(next)
  listeners.forEach((listener) => listener())
}

function setPreset(preset: ThemePreset): void {
  updateCustomization({ ...customization, preset })
}

function setFont(font: ThemeFont): void {
  updateCustomization({ ...customization, font })
}

function setRadius(radius: ThemeRadius): void {
  updateCustomization({ ...customization, radius })
}

function setScale(scale: ThemeScale): void {
  updateCustomization({ ...customization, scale })
}

function setContentLayout(contentLayout: ContentLayout): void {
  updateCustomization({ ...customization, contentLayout })
}

function resetCustomization(): void {
  updateCustomization({ ...DEFAULT_THEME_CUSTOMIZATION })
}

export function useThemeCustomization(): ThemeCustomizationState {
  const current = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => DEFAULT_THEME_CUSTOMIZATION
  )

  return useMemo(
    () => ({
      defaults: DEFAULT_THEME_CUSTOMIZATION,
      customization: current,
      setPreset,
      setFont,
      setRadius,
      setScale,
      setContentLayout,
      resetCustomization,
    }),
    [current]
  )
}
