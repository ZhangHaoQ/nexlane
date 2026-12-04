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
import { useTranslation } from 'react-i18next'

import { LaneField, Wordmark } from '@/components/brand'

type AuthLayoutProps = {
  children: React.ReactNode
}

const INK_MUTED = 'text-[oklch(0.95_0.01_270)]/70'

export function AuthLayout(props: AuthLayoutProps) {
  const { t } = useTranslation()

  return (
    <div className='bg-background grid min-h-svh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'>
      <aside className='relative hidden overflow-hidden bg-[oklch(0.16_0.02_275)] text-[oklch(0.95_0.01_270)] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16'>
        <LaneField direction='right' glow />
        <Link
          to='/'
          className='relative z-10 w-fit transition-opacity hover:opacity-80'
        >
          <Wordmark className='[&_span]:text-white' />
        </Link>

        <div className='relative z-10 max-w-md'>
          <p className='font-display text-[clamp(2.25rem,3.6vw,3.25rem)] leading-[1.05] font-bold tracking-tight text-balance'>
            {t('One lane to every model.')}
          </p>
          <ul className={`mt-8 space-y-3 text-[15px] leading-6 ${INK_MUTED}`}>
            <li className='flex gap-3'>
              <span
                aria-hidden='true'
                className='bg-brand-amber mt-2.5 size-1.5 shrink-0 rounded-full'
              />
              {t('One API key for OpenAI, Claude, Gemini and more.')}
            </li>
            <li className='flex gap-3'>
              <span
                aria-hidden='true'
                className='bg-brand-cyan mt-2.5 size-1.5 shrink-0 rounded-full'
              />
              {t('Transparent per-token pricing before you route traffic.')}
            </li>
            <li className='flex gap-3'>
              <span
                aria-hidden='true'
                className='bg-primary mt-2.5 size-1.5 shrink-0 rounded-full'
              />
              {t('Keys, usage and billing in one console.')}
            </li>
          </ul>
        </div>

        <p className='relative z-10 font-mono text-xs tracking-[0.14em] text-[oklch(0.95_0.01_270)]/45 uppercase'>
          {t('AI model API with transparent pricing')}
        </p>
      </aside>

      <div className='relative flex min-h-svh flex-col'>
        <Link
          to='/'
          className='absolute top-6 left-6 z-10 transition-opacity hover:opacity-80 lg:hidden'
        >
          <Wordmark tileClassName='size-7' className='[&_span]:text-[15px]' />
        </Link>
        <div className='flex flex-1 items-center justify-center px-6 pt-24 pb-12 lg:py-12'>
          <div className='w-full max-w-md'>{props.children}</div>
        </div>
      </div>
    </div>
  )
}
