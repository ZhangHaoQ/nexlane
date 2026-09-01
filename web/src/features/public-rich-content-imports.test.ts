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

test('keeps optional public markdown content behind lazy boundaries', () => {
  const notificationSource = readFileSync(
    new URL('../components/notification-popover.tsx', import.meta.url),
    'utf8'
  )
  const homeSource = readFileSync(
    new URL('./home/index.tsx', import.meta.url),
    'utf8'
  )
  const aboutSource = readFileSync(
    new URL('./about/index.tsx', import.meta.url),
    'utf8'
  )
  const legalSource = readFileSync(
    new URL('./legal/legal-document.tsx', import.meta.url),
    'utf8'
  )

  for (const source of [
    notificationSource,
    homeSource,
    aboutSource,
    legalSource,
  ]) {
    assert.match(
      source,
      /lazy\(\(\) =>\s*import\('@\/components\/rich-content'\)/
    )
    assert.doesNotMatch(source, /from '@\/components\/rich-content'/)
  }
})
