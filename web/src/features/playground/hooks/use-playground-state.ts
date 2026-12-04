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
import { useCallback, useEffect, useRef, useState } from 'react'

import { DEFAULT_CONFIG, DEFAULT_PARAMETER_ENABLED } from '../constants'
import {
  saveConfig,
  saveParameterEnabled,
  saveMessages,
  applyMessageStateUpdate,
  getInitialParameterEnabled,
  getInitialPlaygroundConfig,
  loadMessages,
  createConversation,
  getConversationMessagesKey,
  getConversationTitle,
  loadActiveConversationId,
  loadConversations,
  removeConversationMessages,
  saveActiveConversationId,
  saveConversations,
  upsertConversation,
  type MessageStateUpdater,
  type PlaygroundConversation,
} from '../lib'
import type {
  Message,
  PlaygroundConfig,
  ParameterEnabled,
  ModelOption,
  GroupOption,
} from '../types'

const MESSAGE_SAVE_DEBOUNCE_MS = 500

/**
 * Main state management hook for playground
 */
export function usePlaygroundState() {
  // Load initial state from localStorage
  const [config, setConfig] = useState<PlaygroundConfig>(
    getInitialPlaygroundConfig
  )

  const [parameterEnabled, setParameterEnabled] = useState<ParameterEnabled>(
    getInitialParameterEnabled
  )

  const [messages, setMessages] = useState<Message[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(true)
  const messagesSaveTimerRef = useRef<number | null>(null)
  const latestMessagesRef = useRef<Message[]>(messages)
  const hasLoadedMessagesRef = useRef(false)

  const [models, setModels] = useState<ModelOption[]>([])
  const [groups, setGroups] = useState<GroupOption[]>([])

  const [conversations, setConversations] =
    useState<PlaygroundConversation[]>(loadConversations)
  const [activeConversationId, setActiveConversationId] = useState(
    loadActiveConversationId
  )
  const activeConversationIdRef = useRef(activeConversationId)
  const configRef = useRef(config)
  configRef.current = config

  // Keep the list in step: listed once it has a user message, dropped when
  // cleared.
  const touchConversation = useCallback(
    (id: string, messagesToSave: Message[]) => {
      const title = getConversationTitle(messagesToSave)
      setConversations((prev) => {
        // A cleared conversation leaves the list until it is used again.
        if (!title && !prev.some((item) => item.id === id)) return prev
        const next = title
          ? upsertConversation(prev, {
              id,
              title,
              model: configRef.current.model,
              updatedAt: Date.now(),
            })
          : prev.filter((item) => item.id !== id)
        saveConversations(next)
        return next
      })
    },
    []
  )

  const writeMessagesNow = useCallback(() => {
    const id = activeConversationIdRef.current
    saveMessages(latestMessagesRef.current, getConversationMessagesKey(id))
    touchConversation(id, latestMessagesRef.current)
  }, [touchConversation])

  const flushPendingSave = useCallback(() => {
    if (messagesSaveTimerRef.current === null) return
    window.clearTimeout(messagesSaveTimerRef.current)
    messagesSaveTimerRef.current = null
    writeMessagesNow()
  }, [writeMessagesNow])

  const persistMessages = useCallback(
    (messagesToSave: Message[]) => {
      latestMessagesRef.current = messagesToSave

      if (!hasLoadedMessagesRef.current) {
        return
      }

      if (messagesSaveTimerRef.current !== null) {
        window.clearTimeout(messagesSaveTimerRef.current)
      }

      messagesSaveTimerRef.current = window.setTimeout(() => {
        messagesSaveTimerRef.current = null
        writeMessagesNow()
      }, MESSAGE_SAVE_DEBOUNCE_MS)
    },
    [writeMessagesNow]
  )

  useEffect(() => {
    let cancelled = false

    window.setTimeout(() => {
      const id = activeConversationIdRef.current
      const loadedMessages = loadMessages(getConversationMessagesKey(id)) ?? []
      if (cancelled) {
        return
      }

      latestMessagesRef.current = loadedMessages
      hasLoadedMessagesRef.current = true
      setMessages(loadedMessages)
      setIsLoadingMessages(false)
      // History saved before conversations existed gets a list entry.
      touchConversation(id, loadedMessages)
    }, 0)

    return () => {
      cancelled = true
    }
  }, [touchConversation])

  useEffect(
    () => () => {
      if (messagesSaveTimerRef.current !== null) {
        window.clearTimeout(messagesSaveTimerRef.current)
        saveMessages(
          latestMessagesRef.current,
          getConversationMessagesKey(activeConversationIdRef.current)
        )
      }
    },
    []
  )

  const switchConversation = useCallback((id: string, next: Message[]) => {
    activeConversationIdRef.current = id
    saveActiveConversationId(id)
    setActiveConversationId(id)
    latestMessagesRef.current = next
    setMessages(next)
  }, [])

  const selectConversation = useCallback(
    (id: string) => {
      if (id === activeConversationIdRef.current) return
      flushPendingSave()
      switchConversation(id, loadMessages(getConversationMessagesKey(id)) ?? [])
    },
    [flushPendingSave, switchConversation]
  )

  const startConversation = useCallback(() => {
    flushPendingSave()
    if (latestMessagesRef.current.length === 0) return
    switchConversation(createConversation(configRef.current.model).id, [])
  }, [flushPendingSave, switchConversation])

  const deleteConversation = useCallback(
    (id: string) => {
      removeConversationMessages(id)
      setConversations((prev) => {
        const next = prev.filter((item) => item.id !== id)
        saveConversations(next)
        return next
      })
      if (id !== activeConversationIdRef.current) return
      if (messagesSaveTimerRef.current !== null) {
        window.clearTimeout(messagesSaveTimerRef.current)
        messagesSaveTimerRef.current = null
      }
      switchConversation(createConversation(configRef.current.model).id, [])
    },
    [switchConversation]
  )

  // Update config with automatic save
  const updateConfig = useCallback(
    <K extends keyof PlaygroundConfig>(key: K, value: PlaygroundConfig[K]) => {
      setConfig((prev) => {
        const updated = { ...prev, [key]: value }
        saveConfig(updated)
        return updated
      })
    },
    []
  )

  // Update parameter enabled with automatic save
  const updateParameterEnabled = useCallback(
    (key: keyof ParameterEnabled, value: boolean) => {
      setParameterEnabled((prev) => {
        const updated = { ...prev, [key]: value }
        saveParameterEnabled(updated)
        return updated
      })
    },
    []
  )

  // Update messages with automatic save
  const updateMessages = useCallback(
    (updater: MessageStateUpdater) => {
      setMessages((prev) => {
        const newMessages = applyMessageStateUpdate(prev, updater)
        persistMessages(newMessages)
        return newMessages
      })
    },
    [persistMessages]
  )

  // Clear all messages
  const clearMessages = useCallback(() => {
    updateMessages([])
  }, [updateMessages])

  // Reset config to defaults
  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_CONFIG)
    setParameterEnabled(DEFAULT_PARAMETER_ENABLED)
    saveConfig(DEFAULT_CONFIG)
    saveParameterEnabled(DEFAULT_PARAMETER_ENABLED)
  }, [])

  return {
    // State
    config,
    parameterEnabled,
    messages,
    isLoadingMessages,
    models,
    groups,
    conversations,
    activeConversationId,

    // Setters
    setModels,
    setGroups,

    // Actions
    updateConfig,
    updateParameterEnabled,
    updateMessages,
    clearMessages,
    resetConfig,
    selectConversation,
    startConversation,
    deleteConversation,
  }
}
