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

import { STORAGE_KEYS } from '../../../constants'
import type { Message } from '../../../types'
import {
  getConversationMessagesKey,
  getConversationTitle,
  LEGACY_CONVERSATION_ID,
  MAX_CONVERSATIONS,
  upsertConversation,
  type PlaygroundConversation,
} from '../conversations'

function message(from: Message['from'], content: string): Message {
  return { key: `${from}-${content}`, from, versions: [{ id: 'v1', content }] }
}

function conversation(id: string, updatedAt: number): PlaygroundConversation {
  return { id, title: id, model: 'gpt-4o-mini', updatedAt }
}

describe('playground conversation storage', () => {
  test('keeps the pre-existing conversation on the original messages key', () => {
    assert.equal(
      getConversationMessagesKey(LEGACY_CONVERSATION_ID),
      STORAGE_KEYS.MESSAGES
    )
    assert.equal(
      getConversationMessagesKey('c123'),
      `${STORAGE_KEYS.MESSAGES}:c123`
    )
  })

  test('titles a conversation from its first user message on one line', () => {
    const title = getConversationTitle([
      message('assistant', 'Hello'),
      message('user', '  Write a\nfunction  '),
    ])

    assert.equal(title, 'Write a function')
  })

  test('leaves a conversation untitled until the user sends a message', () => {
    assert.equal(getConversationTitle([message('assistant', 'Hi')]), '')
  })

  test('truncates long titles with an ellipsis', () => {
    const title = getConversationTitle([message('user', 'x'.repeat(80))])

    assert.equal(title, `${'x'.repeat(48)}…`)
  })

  test('moves an updated conversation to the top without duplicating it', () => {
    const list = [conversation('a', 3), conversation('b', 2)]

    const next = upsertConversation(list, conversation('b', 5))

    assert.deepEqual(
      next.map((item) => item.id),
      ['b', 'a']
    )
  })

  test('drops the oldest conversations beyond the cap', () => {
    const list = Array.from({ length: MAX_CONVERSATIONS }, (_, index) =>
      conversation(`c${index}`, index + 1)
    )

    const next = upsertConversation(list, conversation('new', 1000))

    assert.equal(next.length, MAX_CONVERSATIONS)
    assert.equal(next[0].id, 'new')
    assert.ok(!next.some((item) => item.id === 'c0'))
  })
})
