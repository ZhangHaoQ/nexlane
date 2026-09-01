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
import { test } from 'node:test'

test('keeps pricing catalog controls touch-sized on mobile', () => {
  const source = readFileSync(
    new URL('./pricing-toolbar.tsx', import.meta.url),
    'utf8'
  )

  assert.match(source, /h-11 items-center[^']*sm:h-\[26px\]/)
  assert.match(source, /w-11 sm:w-7/)
  assert.match(source, /h-11 gap-1\.5 sm:h-8 xl:hidden/)
  assert.match(source, /h-11 gap-1\.5 px-3 text-xs sm:h-8/)
})
