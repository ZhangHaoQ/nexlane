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
import {
  BarChartIcon,
  CodeSquareIcon,
  GraduationCapIcon,
  MessageSquarePlusIcon,
  NotepadTextIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

type PlaygroundEmptyStateProps = {
  onSelectPrompt: (prompt: string) => void
  /** Shown above the starter prompts, e.g. the selected model's card. */
  header?: ReactNode
}

const starterPrompts = [
  { icon: BarChartIcon, text: 'Analyze data' },
  { icon: NotepadTextIcon, text: 'Summarize text' },
  { icon: CodeSquareIcon, text: 'Code' },
  { icon: GraduationCapIcon, text: 'Get advice' },
]

export function PlaygroundEmptyState({
  onSelectPrompt,
  header,
}: PlaygroundEmptyStateProps) {
  const { t } = useTranslation()

  return (
    <div className='flex min-h-[min(520px,calc(100svh-18rem))] items-center justify-center px-1 py-8 md:py-12'>
      <div className='grid w-full max-w-2xl gap-5 text-center'>
        {header ?? (
          <div className='bg-card text-muted-foreground mx-auto flex size-11 items-center justify-center rounded-xl shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.05)]'>
            <MessageSquarePlusIcon className='size-5' aria-hidden='true' />
          </div>
        )}

        <div className='grid gap-2'>
          <h2 className='text-xl font-semibold tracking-[-0.02em] text-balance md:text-[26px]'>
            {t('Start a playground chat')}
          </h2>
          <p className='text-muted-foreground mx-auto max-w-lg text-sm leading-6 text-balance'>
            {t(
              'Test a model with a starter prompt, or write your own request below.'
            )}
          </p>
        </div>

        <div className='mt-2 grid gap-2.5 sm:grid-cols-2'>
          {starterPrompts.map(({ icon: Icon, text }) => {
            const prompt = t(text)

            return (
              <button
                type='button'
                className='bg-muted/60 hover:bg-muted focus-visible:ring-ring/40 group/prompt flex min-h-12 items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors outline-none focus-visible:ring-2'
                key={text}
                onClick={() => onSelectPrompt(prompt)}
              >
                <span className='bg-card text-muted-foreground group-hover/prompt:text-foreground flex size-7 shrink-0 items-center justify-center rounded-lg shadow-[0_0_0_0.5px_var(--border)] transition-colors'>
                  <Icon aria-hidden='true' className='size-3.5' />
                </span>
                <span>{prompt}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
