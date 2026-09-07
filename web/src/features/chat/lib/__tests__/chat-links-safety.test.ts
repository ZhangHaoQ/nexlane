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

import { parseChatConfig, resolveChatUrl } from '../chat-links'

const serverAddress = 'https://api.example.test'
test('rejects executable URLs and keys sent over remote HTTP', () => {
  for (const template of [
    'javascript:alert(1)',
    'data:text/html,hello',
    'file:///tmp/config',
    'java\tscript:alert(1)',
    'http://client.example.test/?key={key}',
  ]) {
    assert.equal(
      resolveChatUrl({ template, serverAddress, apiKey: 'test' }),
      ''
    )
  }
})
test('keeps HTTPS and local clients; encodes keys without query injection', () => {
  assert.equal(
    resolveChatUrl({
      template: 'https://client.example.test/?key={key}',
      serverAddress,
      apiKey: 'abc&next=bad',
    }),
    'https://client.example.test/?key=sk-abc%26next%3Dbad'
  )
  assert.ok(
    resolveChatUrl({
      template: 'http://localhost:3000/?key={key}',
      serverAddress,
      apiKey: 'test',
    })
  )
  assert.ok(
    resolveChatUrl({
      template: 'cherrystudio://providers/api-keys?data={cherryConfig}',
      serverAddress,
      apiKey: 'test',
    }).startsWith('cherrystudio://')
  )
})
test('filters unsafe presets without reassigning their stable IDs', () => {
  assert.deepEqual(
    parseChatConfig([
      { bad: 'javascript:alert(1)' },
      { valid: 'https://chat.example.test' },
    ]).map((p) => p.id),
    ['1']
  )
})
