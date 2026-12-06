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
import { ArrowRight, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

/*
  Ticks adapted from the Bencho "Checklist" block
  (https://bencho.dev/blocks/checklist, MIT, Copyright (c) 2026 Lorenzo Cabra):
  the ring stays put while the fill opens from the middle, the tick is drawn
  on with stroke-dashoffset, and a rule sized to the words strikes them out.
  Items tick themselves from account state, so the motion plays when a step
  is finished, not on every visit.
*/

const DISMISSED_KEY = 'nexlane:onboarding-dismissed'
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

type OnboardingItem = {
  id: string
  label: string
  done: boolean
  to: '/keys' | '/wallet' | '/playground'
  action: string
}

/**
 * First-run checklist: a key, some credit, a first request. Hidden once all
 * three are done or when the user closes it.
 */
export function OverviewOnboardingChecklist(props: {
  hasApiKey: boolean
  hasCredit: boolean
  hasRequest: boolean
}) {
  const { t } = useTranslation()
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISSED_KEY) === '1'
    } catch {
      return false
    }
  })

  const items: OnboardingItem[] = [
    {
      id: 'key',
      label: t('Create an API key'),
      done: props.hasApiKey,
      to: '/keys',
      action: t('Create key'),
    },
    {
      id: 'credit',
      label: t('Add credit to your balance'),
      done: props.hasCredit,
      to: '/wallet',
      action: t('Top up'),
    },
    {
      id: 'request',
      label: t('Send your first request'),
      done: props.hasRequest,
      to: '/playground',
      action: t('Try it'),
    },
  ]
  const doneCount = items.filter((item) => item.done).length
  if (dismissed || doneCount === items.length) return null

  return (
    <section className='bg-card flex flex-col gap-4 rounded-2xl border p-5 sm:p-6'>
      <div className='flex items-start justify-between gap-3'>
        <div>
          <h2 className='text-base font-semibold'>{t('Get started')}</h2>
          <p className='text-muted-foreground mt-1 text-sm'>
            {t('{{done}} of {{total}} done', {
              done: doneCount,
              total: items.length,
            })}
          </p>
        </div>
        <button
          type='button'
          onClick={() => {
            setDismissed(true)
            try {
              window.localStorage.setItem(DISMISSED_KEY, '1')
            } catch {
              // Storage can be unavailable; hiding for this visit is enough.
            }
          }}
          aria-label={t('Hide checklist')}
          className='text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring inline-flex size-8 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none'
        >
          <X className='size-4' aria-hidden='true' />
        </button>
      </div>

      <ol className='flex flex-col gap-1'>
        {items.map((item) => (
          <li
            key={item.id}
            className='flex min-h-12 items-center gap-3 rounded-xl px-1'
          >
            <span
              role='img'
              aria-label={item.done ? t('Done') : t('Not done')}
              className='relative grid size-5 shrink-0 place-items-center overflow-hidden rounded-[6px] shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--foreground)_28%,transparent)]'
            >
              <span
                aria-hidden='true'
                className='bg-foreground absolute inset-0 origin-center motion-reduce:transition-none'
                style={{
                  transform: item.done ? 'scale(1)' : 'scale(0)',
                  transition: `transform 380ms ${EASE}`,
                }}
              />
              <svg
                aria-hidden='true'
                viewBox='0 0 16 16'
                className='stroke-background relative size-[68%] fill-none'
                strokeWidth={2.6}
                strokeLinecap='round'
                strokeLinejoin='round'
              >
                <path
                  d='M3 8.5 6.5 12 13 4.5'
                  pathLength={1}
                  className='motion-reduce:transition-none'
                  style={{
                    strokeDasharray: 1,
                    strokeDashoffset: item.done ? 0 : 1,
                    transition: `stroke-dashoffset 320ms ${EASE} ${item.done ? '180ms' : '0ms'}`,
                  }}
                />
              </svg>
            </span>

            <span
              className={cn(
                'relative inline-block text-sm transition-colors duration-300',
                item.done ? 'text-muted-foreground' : 'text-foreground'
              )}
            >
              {item.label}
              <span
                aria-hidden='true'
                className='absolute inset-x-0 top-[52%] h-[1.5px] origin-left rounded-full bg-current motion-reduce:transition-none'
                style={{
                  transform: item.done ? 'scaleX(1)' : 'scaleX(0)',
                  transition: `transform 360ms ${EASE} ${item.done ? '260ms' : '0ms'}`,
                }}
              />
            </span>

            {item.done ? null : (
              <Link
                to={item.to}
                className='text-primary ml-auto inline-flex min-h-9 shrink-0 items-center gap-1 text-sm font-semibold'
              >
                {item.action}
                <ArrowRight className='size-4' aria-hidden='true' />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
