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
import { ArrowRight, Layers, Receipt, Route, ShieldCheck } from 'lucide-react'

import { AnimateInView } from '@/components/animate-in-view'
import { cn } from '@/lib/utils'

import { useHomeCatalog } from '../../hooks'
import { useHomeTranslation } from '../../use-home-translation'

const CARD_CLASS =
  'bg-card flex flex-col gap-3 rounded-2xl p-6 shadow-[0_0_0_0.5px_var(--border),inset_0_1px_0_color-mix(in_oklab,var(--foreground)_5%,transparent)] transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-[0_0_0_0.5px_color-mix(in_oklab,var(--foreground)_22%,transparent),0_12px_28px_-16px_rgb(0_0_0/0.16)] motion-reduce:hover:translate-y-0 md:p-7'
const ICON_TILE =
  'border-border/70 from-muted/80 to-muted/25 text-foreground/75 flex size-11 items-center justify-center rounded-xl border bg-linear-to-b shadow-[inset_0_1px_0_color-mix(in_oklch,var(--foreground)_7%,transparent)]'
const ROUTE_CLASS =
  'bg-card flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm shadow-[0_0_0_0.5px_var(--border),inset_0_1px_0_color-mix(in_oklab,var(--foreground)_4%,transparent)]'

/** "Why Nexlane": four product promises, then how a request is routed. */
export function HowItWorks() {
  const { t } = useHomeTranslation()
  const catalog = useHomeCatalog()
  const features = [
    {
      id: 'formats',
      icon: Layers,
      title: t('One API, every format'),
      body: t(
        'Send requests in OpenAI, Anthropic Messages or Gemini format. Streaming, tool calls and vision work out of the box.'
      ),
    },
    {
      id: 'routes',
      icon: Route,
      title: t('Multiple upstream routes'),
      body: t(
        'A model can be served by several upstream channels. Traffic is spread by priority and weight, and failed requests can retry on another route.'
      ),
    },
    {
      id: 'billing',
      icon: Receipt,
      title: t('Billing per request'),
      body: t(
        'See the tokens, cost and route of every request. One prepaid balance covers every provider.'
      ),
    },
    {
      id: 'keys',
      icon: ShieldCheck,
      title: t('Keys you control'),
      body: t(
        'Limit each key by model, IP and quota, and revoke it in one click.'
      ),
    },
  ]

  return (
    <section className='relative z-10 px-4 py-20 sm:px-6 md:py-28'>
      <div className='mx-auto max-w-6xl'>
        <AnimateInView className='flex flex-wrap items-end justify-between gap-6'>
          <h2 className='font-display max-w-2xl text-[clamp(1.9rem,3.6vw,2.75rem)] leading-tight font-bold tracking-tight text-balance'>
            {t('Use any model without integrating every provider.')}
          </h2>
          <p className='text-muted-foreground max-w-md text-base leading-7'>
            {t(
              'One integration replaces separate SDKs, keys and invoices. To switch models, change one string.'
            )}
          </p>
        </AnimateInView>

        <ul className='mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {features.map((feature) => (
            <AnimateInView as='li' key={feature.id} className={CARD_CLASS}>
              <span className={ICON_TILE}>
                <feature.icon aria-hidden='true' className='size-5' />
              </span>
              <h3 className='mt-1 text-lg font-semibold'>{feature.title}</h3>
              <p className='text-muted-foreground text-sm leading-6'>
                {feature.body}
              </p>
            </AnimateInView>
          ))}
        </ul>

        <AnimateInView className='bg-muted/35 relative isolate mt-16 overflow-hidden rounded-3xl p-6 shadow-[0_0_0_0.5px_var(--border),inset_0_1px_0_color-mix(in_oklab,var(--foreground)_5%,transparent)] md:p-10'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(color-mix(in_oklab,var(--foreground)_11%,transparent)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_85%_80%_at_75%_50%,black_25%,transparent_100%)] [background-size:18px_18px]'
          />
          <p className='text-primary text-xs font-semibold tracking-[0.14em] uppercase'>
            {t('How routing works')}
          </p>
          <h2 className='font-display mt-3 text-[clamp(1.6rem,3vw,2.25rem)] leading-tight font-bold tracking-tight text-balance'>
            {t('You choose the model. Nexlane chooses the route.')}
          </h2>

          <div className='mt-8 grid items-center gap-4 lg:grid-cols-[1fr_44px_1.15fr_56px_1.2fr] lg:gap-0'>
            <div className='bg-card rounded-2xl p-5 shadow-[0_0_0_0.5px_var(--border),inset_0_1px_0_color-mix(in_oklab,var(--foreground)_5%,transparent)]'>
              <p className='text-muted-foreground text-xs font-medium'>
                {t('Your app')}
              </p>
              <p className='mt-1.5 truncate font-mono text-sm'>
                model: &quot;{catalog.exampleModel}&quot;
              </p>
            </div>
            <div className='flex items-center justify-center'>
              <ArrowRight
                aria-hidden='true'
                className='text-muted-foreground size-5 rotate-90 lg:hidden'
              />
              <svg
                aria-hidden='true'
                viewBox='0 0 44 24'
                className='text-border hidden h-6 w-11 lg:block'
                fill='none'
              >
                <path
                  d='M0 12 H42'
                  stroke='currentColor'
                  strokeWidth='1.25'
                  strokeDasharray='3 3'
                />
                <circle cx='40' cy='12' r='2.5' className='fill-primary' />
              </svg>
            </div>
            <div className='bg-primary text-primary-foreground rounded-2xl p-5 shadow-[0_14px_34px_-16px_color-mix(in_oklab,var(--primary)_60%,transparent),inset_0_1px_0_color-mix(in_oklab,white_20%,transparent)]'>
              <p className='font-display text-lg font-bold'>
                {t('Nexlane router')}
              </p>
              <p className='text-primary-foreground/85 mt-1.5 text-xs leading-5'>
                {t(
                  'Authentication · balance check · format conversion · route selection'
                )}
              </p>
            </div>
            <div className='flex items-center justify-center'>
              <ArrowRight
                aria-hidden='true'
                className='text-muted-foreground size-5 rotate-90 lg:hidden'
              />
              <svg
                aria-hidden='true'
                viewBox='0 0 56 144'
                className='hidden h-36 w-14 lg:block'
                fill='none'
              >
                <path
                  d='M0 72 C24 72, 28 24, 56 24'
                  className='stroke-border'
                  strokeWidth='1.25'
                  strokeDasharray='3 3'
                />
                <path
                  d='M0 72 H56'
                  className='stroke-primary'
                  strokeWidth='1.75'
                />
                <path
                  d='M0 72 C24 72, 28 120, 56 120'
                  className='stroke-border'
                  strokeWidth='1.25'
                  strokeDasharray='3 3'
                />
                <circle cx='52' cy='72' r='3' className='fill-primary' />
              </svg>
            </div>
            <ol className='space-y-2.5 py-1'>
              <li className={cn(ROUTE_CLASS, 'opacity-75')}>
                <span className='flex items-center gap-2'>
                  <span
                    aria-hidden='true'
                    className='size-1.5 rounded-full bg-red-500/80'
                  />
                  {t('Route {{index}}', { index: 1 })}
                </span>
                <span className='font-mono text-xs font-semibold text-red-700 dark:text-red-400'>
                  {t('Timed out')}
                </span>
              </li>
              <li
                className={cn(
                  ROUTE_CLASS,
                  'shadow-[0_0_0_1.5px_var(--primary),0_8px_24px_-12px_color-mix(in_oklab,var(--primary)_35%,transparent)]'
                )}
              >
                <span className='flex items-center gap-2 font-semibold'>
                  <span
                    aria-hidden='true'
                    className='size-2 rounded-full bg-emerald-500'
                  />
                  {t('Route {{index}}', { index: 2 })}
                </span>
                <span className='font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400'>
                  {t('Served')}
                </span>
              </li>
              <li className={cn(ROUTE_CLASS, 'text-muted-foreground opacity-80')}>
                <span className='flex items-center gap-2'>
                  <span
                    aria-hidden='true'
                    className='bg-muted-foreground/40 size-1.5 rounded-full'
                  />
                  {t('Route {{index}}', { index: 3 })}
                </span>
                <span className='font-mono text-xs'>{t('Standby')}</span>
              </li>
            </ol>
          </div>
        </AnimateInView>
      </div>
    </section>
  )
}
