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
import { readFileSync } from 'node:fs'
import test from 'node:test'

const themeSwitchSource = readFileSync(
  new URL('./theme-switch.tsx', import.meta.url),
  'utf8'
)
const deferredControlsSource = readFileSync(
  new URL('./deferred-public-controls.tsx', import.meta.url),
  'utf8'
)

test('exposes the active theme as a radio-menu selection', () => {
  assert.match(
    themeSwitchSource,
    /<DropdownMenuRadioGroup\s+value=\{theme\}\s+onValueChange=\{handleThemeChange\}\s*>/
  )
  for (const value of ['light', 'dark', 'system']) {
    assert.match(
      themeSwitchSource,
      new RegExp(
        `<DropdownMenuRadioItem\\s+value='${value}'\\s+closeOnClick\\s+className='min-h-11'\\s*>`
      )
    )
  }
  assert.doesNotMatch(themeSwitchSource, /<Check\b/)
})

test('identifies the deferred theme control as a menu trigger', () => {
  const themeTriggerSource = deferredControlsSource.match(
    /function ThemeTrigger[\s\S]*?\n}\n\nfunction NotificationTrigger/
  )?.[0]
  assert.ok(themeTriggerSource)
  assert.match(themeTriggerSource, /aria-haspopup='menu'/)
  assert.match(themeTriggerSource, /aria-expanded=\{loading\}/)
})
