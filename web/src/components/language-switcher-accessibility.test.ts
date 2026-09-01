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

const languageSwitcherSource = readFileSync(
  new URL('./language-switcher.tsx', import.meta.url),
  'utf8'
)
const deferredControlsSource = readFileSync(
  new URL('./deferred-public-controls.tsx', import.meta.url),
  'utf8'
)

test('exposes the active interface language as a radio-menu selection', () => {
  assert.match(
    languageSwitcherSource,
    /<DropdownMenuRadioGroup\s+value=\{currentLanguage\}\s+onValueChange=\{handleLanguageValueChange\}\s*>/
  )
  assert.match(
    languageSwitcherSource,
    /<DropdownMenuRadioItem\s+key=\{lang\.code\}\s+value=\{lang\.code\}\s+closeOnClick\s+className='min-h-11'\s*>/
  )
  assert.doesNotMatch(languageSwitcherSource, /<Check\b/)
})

test('identifies the deferred language control as a menu trigger', () => {
  const languageTriggerSource = deferredControlsSource.match(
    /function LanguageTrigger[\s\S]*?\n}\n\nfunction ThemeTrigger/
  )?.[0]
  assert.ok(languageTriggerSource)
  assert.match(languageTriggerSource, /aria-haspopup='menu'/)
  assert.match(languageTriggerSource, /aria-expanded=\{loading\}/)
  assert.match(languageTriggerSource, /<Languages\s+aria-hidden='true'/)
})
