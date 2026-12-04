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
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { ModelGroupSelector } from '@/components/model-group-selector'

import { ConversationList } from './components/chat/conversation-list'
import { PlaygroundChat } from './components/chat/playground-chat'
import { PlaygroundModelCard } from './components/chat/playground-model-card'
import { PlaygroundInput } from './components/input/playground-input'
import {
  useChatHandler,
  usePlaygroundConversation,
  usePlaygroundOptions,
  usePlaygroundState,
} from './hooks'

export function Playground() {
  const { t } = useTranslation()
  const {
    config,
    parameterEnabled,
    messages,
    isLoadingMessages,
    models,
    groups,
    updateMessages,
    setModels,
    setGroups,
    updateConfig,
    updateParameterEnabled,
    clearMessages,
    conversations,
    activeConversationId,
    selectConversation,
    startConversation,
    deleteConversation,
  } = usePlaygroundState()

  const { sendChat, stopGeneration, isGenerating } = useChatHandler({
    config,
    parameterEnabled,
    onMessageUpdate: updateMessages,
  })

  const {
    editingMessageKey,
    handleSendMessage,
    handleRegenerateMessage,
    handleEditMessage,
    handleEditOpenChange,
    applyEdit,
    handleDeleteMessage,
  } = usePlaygroundConversation({
    messages,
    updateMessages,
    sendChat,
  })

  const handleClearMessages = () => {
    handleEditOpenChange(false)
    clearMessages()
  }

  const handleNewConversation = () => {
    handleEditOpenChange(false)
    startConversation()
  }

  const { isLoadingModels } = usePlaygroundOptions({
    currentGroup: config.group,
    currentModel: config.model,
    setGroups,
    setModels,
    updateConfig,
  })

  return (
    <div className='relative flex size-full min-h-0 overflow-hidden'>
      <ConversationList
        conversations={conversations}
        activeId={activeConversationId}
        disabled={isGenerating}
        onSelect={selectConversation}
        onNew={handleNewConversation}
        onDelete={deleteConversation}
        className='hidden lg:flex'
      />
      <div className='flex min-h-0 min-w-0 flex-1 flex-col'>
        <div className='border-border/60 flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4'>
          <div className='hidden min-w-0 md:block'>
            <ModelGroupSelector
              selectedModel={config.model}
              models={models}
              onModelChange={(value) => updateConfig('model', value)}
              selectedGroup={config.group}
              groups={groups}
              onGroupChange={(value) => updateConfig('group', value)}
              disabled={isGenerating || isLoadingModels}
            />
          </div>
          <button
            type='button'
            onClick={handleNewConversation}
            disabled={isGenerating}
            className='bg-card hover:bg-muted focus-visible:ring-ring/40 ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium shadow-[0_0_0_0.5px_var(--border)] outline-none focus-visible:ring-2 disabled:opacity-50 lg:hidden'
          >
            <Plus aria-hidden='true' className='size-4' />
            {t('New chat')}
          </button>
        </div>
        {/* Full-width scroll container: scrolling works even over side whitespace */}
        <div className='flex min-h-0 flex-1 flex-col overflow-hidden'>
          <PlaygroundChat
            emptyStateHeader={<PlaygroundModelCard modelName={config.model} />}
            messages={messages}
            isLoadingMessages={isLoadingMessages}
            onRegenerateMessage={handleRegenerateMessage}
            onEditMessage={handleEditMessage}
            onDeleteMessage={handleDeleteMessage}
            onSelectPrompt={handleSendMessage}
            isGenerating={isGenerating}
            editingKey={editingMessageKey}
            onCancelEdit={handleEditOpenChange}
            onSaveEdit={(newContent) => applyEdit(newContent, false)}
            onSaveEditAndSubmit={(newContent) => applyEdit(newContent, true)}
          />
        </div>

        {/* Input area: center content and constrain to the same container width */}
        <div className='mx-auto w-full max-w-4xl'>
          <PlaygroundInput
            config={config}
            disabled={isGenerating}
            groups={groups}
            groupValue={config.group}
            isGenerating={isGenerating}
            isModelLoading={isLoadingModels}
            modelValue={config.model}
            models={models}
            onGroupChange={(value) => updateConfig('group', value)}
            onConfigChange={updateConfig}
            onClearMessages={handleClearMessages}
            onModelChange={(value) => updateConfig('model', value)}
            onParameterEnabledChange={updateParameterEnabled}
            onStop={stopGeneration}
            onSubmit={handleSendMessage}
            parameterEnabled={parameterEnabled}
            hasMessages={messages.length > 0}
            selectorInHeader
          />
        </div>
      </div>
    </div>
  )
}
