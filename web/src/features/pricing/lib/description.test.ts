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

import { localizeDescription } from './description'

const both = JSON.stringify({ zh: '中文描述', en: 'English text' })

test('localizeDescription picks the visitor language', () => {
  assert.equal(localizeDescription(both, 'zh'), '中文描述')
  assert.equal(localizeDescription(both, 'zh-CN'), '中文描述')
  assert.equal(localizeDescription(both, 'en'), 'English text')
  assert.equal(localizeDescription(both, 'ja'), 'English text')
})

test('localizeDescription falls back to the other language', () => {
  assert.equal(
    localizeDescription(JSON.stringify({ zh: '只有中文' }), 'en'),
    '只有中文'
  )
})

test('localizeDescription keeps plain and malformed text', () => {
  assert.equal(localizeDescription('纯文本描述', 'en'), '纯文本描述')
  assert.equal(localizeDescription('{not json', 'en'), '{not json')
  assert.equal(localizeDescription(undefined, 'en'), undefined)
})
