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
import { getCookie, removeCookie, setCookie } from '@/lib/cookies'
import {
  CONTENT_LAYOUT_VALUES,
  DEFAULT_THEME_CUSTOMIZATION,
  resolveThemeFont,
  THEME_COOKIE_KEYS,
  THEME_FONT_VALUES,
  THEME_PRESET_VALUES,
  THEME_RADIUS_VALUES,
  THEME_SCALE_VALUES,
  type ThemeCustomization,
} from '@/lib/theme-customization-core'

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

function readAllowed<T extends string>(
  read: (name: string) => string | undefined,
  name: string,
  allowed: ReadonlySet<T>,
  fallback: T
): T {
  const value = read(name)
  return value && allowed.has(value as T) ? (value as T) : fallback
}

export function resolveStoredThemeCustomization(
  read: (name: string) => string | undefined
): ThemeCustomization {
  return {
    preset: readAllowed(
      read,
      THEME_COOKIE_KEYS.preset,
      THEME_PRESET_VALUES,
      DEFAULT_THEME_CUSTOMIZATION.preset
    ),
    font: readAllowed(
      read,
      THEME_COOKIE_KEYS.font,
      THEME_FONT_VALUES,
      DEFAULT_THEME_CUSTOMIZATION.font
    ),
    radius: readAllowed(
      read,
      THEME_COOKIE_KEYS.radius,
      THEME_RADIUS_VALUES,
      DEFAULT_THEME_CUSTOMIZATION.radius
    ),
    scale: readAllowed(
      read,
      THEME_COOKIE_KEYS.scale,
      THEME_SCALE_VALUES,
      DEFAULT_THEME_CUSTOMIZATION.scale
    ),
    contentLayout: readAllowed(
      read,
      THEME_COOKIE_KEYS.contentLayout,
      CONTENT_LAYOUT_VALUES,
      DEFAULT_THEME_CUSTOMIZATION.contentLayout
    ),
  }
}

export function getThemeCustomizationAttributes(
  customization: ThemeCustomization
): Record<string, string | null> {
  return {
    'data-theme-preset':
      customization.preset === DEFAULT_THEME_CUSTOMIZATION.preset
        ? null
        : customization.preset,
    'data-theme-font': resolveThemeFont(
      customization.font,
      customization.preset
    ),
    'data-theme-radius':
      customization.radius === DEFAULT_THEME_CUSTOMIZATION.radius
        ? null
        : customization.radius,
    'data-theme-scale':
      customization.scale === DEFAULT_THEME_CUSTOMIZATION.scale
        ? null
        : customization.scale,
    'data-theme-content-layout': customization.contentLayout,
  }
}

export function readThemeCustomization(): ThemeCustomization {
  return resolveStoredThemeCustomization(getCookie)
}

export function applyThemeCustomization(
  customization: ThemeCustomization
): void {
  if (typeof document === 'undefined' || !document.body) return

  for (const [name, value] of Object.entries(
    getThemeCustomizationAttributes(customization)
  )) {
    if (value === null) document.body.removeAttribute(name)
    else document.body.setAttribute(name, value)
  }
}

export function persistThemeCustomization(
  customization: ThemeCustomization
): void {
  for (const key of Object.keys(THEME_COOKIE_KEYS) as Array<
    keyof typeof THEME_COOKIE_KEYS
  >) {
    const value = customization[key]
    if (value === DEFAULT_THEME_CUSTOMIZATION[key]) {
      removeCookie(THEME_COOKIE_KEYS[key])
    } else {
      setCookie(THEME_COOKIE_KEYS[key], value, COOKIE_MAX_AGE)
    }
  }
}

export function initializeThemeCustomization(): ThemeCustomization {
  const customization = readThemeCustomization()
  applyThemeCustomization(customization)
  return customization
}
