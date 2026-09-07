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
import { test } from 'node:test'

import { evalExprLocally, type ExtraTokenValues } from '../tier-expr'

const extras = {
  cacheReadTokens: 5,
  cacheCreateTokens: 2,
  cacheCreate1hTokens: 3,
} as ExtraTokenValues
test('evaluates pricing math and only records the selected tier', () => {
  assert.deepEqual(
    evalExprLocally(
      'len > 100 ? tier("long", p * 2 + c * 4) : tier("short", max(p, c))',
      100,
      20,
      extras
    ),
    { cost: 280, matchedTier: 'long', error: null }
  )
  assert.equal(
    evalExprLocally('2 + 3 * 4 + ceil(0.1) + abs(-2)', 0, 0, extras).cost,
    17
  )
  assert.equal(
    evalExprLocally('false ? tier("unused", 1) : tier("used", 2)', 0, 0, extras)
      .matchedTier,
    'used'
  )
})
test('rejects executable code, property access and invalid costs', () => {
  for (const expression of [
    'globalThis',
    'p.constructor',
    '(()=>1)()',
    'Math.max(1,2)',
    '1 / 0',
    '-1',
    '0 / 0',
  ]) {
    assert.ok(evalExprLocally(expression, 1, 2, extras).error, expression)
  }
})
