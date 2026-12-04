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
import { Check, Clipboard } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

/** Ink code panel with a copy action, shared by the developer pages. */
export function CopyableCode(props: {
  label: string
  language: string
  code: string
  className?: string
}) {
  const { t } = useTranslation()
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>(
    'idle'
  )

  useEffect(() => {
    if (copyStatus === 'idle') return
    const timeoutId = window.setTimeout(() => setCopyStatus('idle'), 2000)
    return () => window.clearTimeout(timeoutId)
  }, [copyStatus])

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(props.code)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }

  let copyLabel = t('Copy')
  let copyAnnouncement = ''
  if (copyStatus === 'copied') {
    copyLabel = t('Copied')
    copyAnnouncement = t('{{label}} copied', { label: props.label })
  } else if (copyStatus === 'error') {
    copyLabel = t('Try again')
    copyAnnouncement = t('Could not copy {{label}}. Try again.', {
      label: props.label,
    })
  }

  return (
    <div
      className={
        props.className ??
        'overflow-hidden rounded-2xl bg-[oklch(0.16_0.02_275)] text-[oklch(0.95_0.01_270)] shadow-xl ring-1 ring-white/10'
      }
    >
      <div className='flex min-h-14 items-center justify-between gap-4 border-b border-white/10 px-4 sm:px-5'>
        <div className='flex min-w-0 items-center gap-3'>
          <span className='bg-brand-amber text-brand-amber-foreground rounded-md px-2 py-1 font-mono text-xs font-semibold tracking-wide'>
            {props.language}
          </span>
          <span className='truncate text-sm font-medium'>{props.label}</span>
        </div>
        <button
          type='button'
          onClick={copyCode}
          className='-mr-2 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none'
          aria-label={t('Copy {{label}}', { label: props.label })}
        >
          {copyStatus === 'copied' ? (
            <Check aria-hidden='true' className='size-4' />
          ) : (
            <Clipboard aria-hidden='true' className='size-4' />
          )}
          <span className='hidden sm:inline'>{copyLabel}</span>
        </button>
        <span className='sr-only' role='status' aria-live='polite'>
          {copyAnnouncement}
        </span>
      </div>
      <pre
        tabIndex={0}
        aria-label={props.label}
        className='max-h-[34rem] overflow-auto p-5 font-mono text-[13px] leading-6 text-[oklch(0.9_0.01_270)] focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none sm:p-6 sm:text-sm'
      >
        <code>{props.code}</code>
      </pre>
    </div>
  )
}
