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
import { Link } from '@tanstack/react-router'
import { ArrowRight, Copy } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import type { ApiInfoItem } from '@/features/dashboard/types'
import { fetchTokenKey } from '@/features/keys/api'
import type { ApiKey } from '@/features/keys/types'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { useStatus } from '@/hooks/use-status'
import { getBgColorClass } from '@/lib/colors'
import { resolveDocsLink } from '@/lib/constants'
import { cn } from '@/lib/utils'

const FIELD_CLASS =
  'bg-background/60 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 font-mono text-[13px]'
const COPY_CLASS =
  'text-muted-foreground hover:text-foreground focus-visible:ring-ring/40 flex size-8 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2'

function getBaseUrl(apiInfoUrl?: string): string {
  const origin = typeof window === 'undefined' ? '' : window.location.origin
  const source = (apiInfoUrl?.trim() || origin).replace(/\/+$/, '')
  return source.endsWith('/v1') ? source : `${source}/v1`
}

/**
 * Base URL and the default key, both one click from the clipboard. When the
 * administrator lists several routes, they switch the Base URL.
 */
export function OverviewQuickStart(props: {
  routes: ApiInfoItem[]
  apiKey: ApiKey | null
}) {
  const { t } = useTranslation()
  const { copyToClipboard } = useCopyToClipboard()
  const { status } = useStatus()
  const docsUrl = resolveDocsLink(status?.docs_link as string | undefined)
  const [routeIndex, setRouteIndex] = useState(0)
  const route = props.routes[routeIndex] ?? props.routes[0]
  const baseUrl = getBaseUrl(route?.url)
  const maskedKey = props.apiKey
    ? `sk-…${props.apiKey.key.slice(-4)}`
    : t('No API key yet')

  const copyKey = async () => {
    if (!props.apiKey) return
    const result = await fetchTokenKey(props.apiKey.id)
    if (!result.success || !result.data?.key) {
      toast.error(result.message || t('Failed to copy to clipboard'))
      return
    }
    copyToClipboard(`sk-${result.data.key}`)
  }

  return (
    <section className='bg-card flex min-w-0 flex-col gap-4 rounded-2xl border p-5 sm:p-6'>
      <h3 className='text-sm font-semibold'>{t('Connect your SDK')}</h3>
      <div className='flex flex-col gap-1.5'>
        <span className='text-muted-foreground text-xs'>Base URL</span>
        {props.routes.length > 1 ? (
          <div
            role='radiogroup'
            aria-label={t('Route')}
            className='flex flex-wrap gap-1.5'
          >
            {props.routes.map((item, idx) => (
              <button
                key={item.url}
                type='button'
                role='radio'
                aria-checked={item === route}
                onClick={() => setRouteIndex(idx)}
                className={cn(
                  'focus-visible:ring-ring/40 inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2',
                  item === route
                    ? 'bg-foreground text-background border-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span
                  className={cn(
                    'size-1.5 rounded-full',
                    getBgColorClass(item.color)
                  )}
                />
                {item.route}
              </button>
            ))}
          </div>
        ) : null}
        <div className={FIELD_CLASS}>
          <span className='truncate'>{baseUrl}</span>
          <button
            type='button'
            onClick={() => copyToClipboard(baseUrl)}
            aria-label={t('Copy Base URL')}
            className={COPY_CLASS}
          >
            <Copy aria-hidden='true' className='size-3.5' />
          </button>
        </div>
        {route?.description ? (
          <span className='text-muted-foreground text-xs'>
            {route.description}
          </span>
        ) : null}
      </div>
      <div className='flex flex-col gap-1.5'>
        <span className='text-muted-foreground text-xs'>
          {t('Default API key')}
        </span>
        <div className={FIELD_CLASS}>
          <span className='truncate'>{maskedKey}</span>
          {props.apiKey ? (
            <button
              type='button'
              onClick={() => void copyKey()}
              aria-label={t('Copy API key')}
              className={COPY_CLASS}
            >
              <Copy aria-hidden='true' className='size-3.5' />
            </button>
          ) : (
            <Link to='/keys' className='text-primary text-xs font-semibold'>
              {t('Create')}
            </Link>
          )}
        </div>
      </div>
      <p className='text-muted-foreground text-sm leading-6'>
        {t(
          'Point your OpenAI or Anthropic SDK at the Base URL above to call any model in the catalog.'
        )}
      </p>
      <a
        href={docsUrl}
        target={docsUrl.startsWith('http') ? '_blank' : undefined}
        rel='noopener noreferrer'
        className='text-primary mt-auto inline-flex min-h-9 items-center gap-1 text-sm font-semibold'
      >
        {t('Read the docs')}
        <ArrowRight aria-hidden='true' className='size-4' />
      </a>
    </section>
  )
}
