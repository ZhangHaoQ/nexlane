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
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { THEME_PRESETS } from '../theme-customization'
import { THEME_PRESET_VALUES } from '../theme-customization-core'
import {
  getThemeCustomizationAttributes,
  resolveStoredThemeCustomization,
} from '../theme-customization-runtime'

describe('theme customization runtime', () => {
  test('keeps the display registry and accepted preset values aligned', () => {
    assert.deepEqual(
      THEME_PRESETS.map((preset) => preset.value).sort(),
      [...THEME_PRESET_VALUES].sort()
    )
  })

  test('accepts only supported persisted values', () => {
    const values: Record<string, string> = {
      theme_preset: 'lake-view',
      theme_font: 'serif',
      theme_radius: 'xl',
      theme_scale: 'invalid',
      theme_content_layout: 'centered',
    }

    assert.deepEqual(
      resolveStoredThemeCustomization((name) => values[name]),
      {
        preset: 'lake-view',
        font: 'serif',
        radius: 'xl',
        scale: 'default',
        contentLayout: 'centered',
      }
    )
  })

  test('maps defaults and custom values to the same body attributes', () => {
    assert.deepEqual(
      getThemeCustomizationAttributes({
        preset: 'default',
        font: 'default',
        radius: 'default',
        scale: 'default',
        contentLayout: 'full',
      }),
      {
        'data-theme-preset': null,
        'data-theme-font': 'sans',
        'data-theme-radius': null,
        'data-theme-scale': null,
        'data-theme-content-layout': 'full',
      }
    )

    assert.deepEqual(
      getThemeCustomizationAttributes({
        preset: 'anthropic',
        font: 'default',
        radius: 'lg',
        scale: 'sm',
        contentLayout: 'centered',
      }),
      {
        'data-theme-preset': 'anthropic',
        'data-theme-font': 'serif',
        'data-theme-radius': 'lg',
        'data-theme-scale': 'sm',
        'data-theme-content-layout': 'centered',
      }
    )
  })
})
