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
import { z } from 'zod'

import { STORAGE_KEYS } from '../../constants'
import type { Message } from '../../types'
import { getMessageContent } from '../message/message-utils'

const CONVERSATIONS_KEY = 'playground_conversations'
const ACTIVE_CONVERSATION_KEY = 'playground_active_conversation'

/**
 * The conversation that existed before multi-conversation support keeps the
 * original messages key, so upgrading never loses history.
 */
export const LEGACY_CONVERSATION_ID = 'default'

/** Older conversations beyond this are dropped to stay inside localStorage. */
export const MAX_CONVERSATIONS = 30

const TITLE_MAX_LENGTH = 48

const conversationSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  model: z.string(),
  updatedAt: z.number(),
})

export type PlaygroundConversation = z.infer<typeof conversationSchema>

export function getConversationMessagesKey(id: string): string {
  return id === LEGACY_CONVERSATION_ID
    ? STORAGE_KEYS.MESSAGES
    : `${STORAGE_KEYS.MESSAGES}:${id}`
}

export function createConversation(model: string): PlaygroundConversation {
  return {
    id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    model,
    updatedAt: Date.now(),
  }
}

/** Title from the first user message; empty until the user sends one. */
export function getConversationTitle(messages: Message[]): string {
  const firstUser = messages.find((message) => message.from === 'user')
  const text = firstUser ? getMessageContent(firstUser) : ''
  const singleLine = text.replaceAll(/\s+/g, ' ').trim()
  return singleLine.length > TITLE_MAX_LENGTH
    ? `${singleLine.slice(0, TITLE_MAX_LENGTH)}…`
    : singleLine
}

/** Newest first; capped so the oldest conversations fall off. */
export function upsertConversation(
  list: PlaygroundConversation[],
  conversation: PlaygroundConversation
): PlaygroundConversation[] {
  const rest = list.filter((item) => item.id !== conversation.id)
  return [conversation, ...rest]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_CONVERSATIONS)
}

export function loadConversations(): PlaygroundConversation[] {
  try {
    const saved = localStorage.getItem(CONVERSATIONS_KEY)
    if (!saved) return []
    const parsed = z.array(conversationSchema).safeParse(JSON.parse(saved))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

export function saveConversations(list: PlaygroundConversation[]): void {
  try {
    localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(list))
  } catch {
    // Storage full or blocked: the list simply is not remembered.
  }
}

export function loadActiveConversationId(): string {
  try {
    return (
      localStorage.getItem(ACTIVE_CONVERSATION_KEY) || LEGACY_CONVERSATION_ID
    )
  } catch {
    return LEGACY_CONVERSATION_ID
  }
}

export function saveActiveConversationId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_CONVERSATION_KEY, id)
  } catch {
    // Falls back to the legacy conversation next time.
  }
}

export function removeConversationMessages(id: string): void {
  try {
    localStorage.removeItem(getConversationMessagesKey(id))
  } catch {
    // Nothing else to clean up.
  }
}
