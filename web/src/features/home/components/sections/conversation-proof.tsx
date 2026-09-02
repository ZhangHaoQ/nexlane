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
import { ArrowRight, Check, CircleDollarSign, Scale } from 'lucide-react'

import { AnimateInView } from '@/components/animate-in-view'
import { getPublicAppLinkRel } from '@/lib/seo'

import { useHomeTranslation } from '../../use-home-translation'

export function ConversationProof() {
  const { t } = useHomeTranslation()
  const costSignals = [
    t('Input and output rates shown separately'),
    t('Billing groups reflected in price comparisons'),
    t('Estimator for request and monthly volume'),
    t('Usage records for production verification'),
  ]

  return (
    <section className='border-border/40 relative z-10 border-y px-6 py-24 md:py-32'>
      <div className='mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[0.82fr_1.18fr] lg:gap-20'>
        <AnimateInView>
          <h2 className='max-w-lg text-2xl leading-tight font-bold tracking-tight text-balance md:text-4xl'>
            {t('See the cost before you send traffic')}
          </h2>
          <p className='text-muted-foreground mt-5 max-w-lg text-sm leading-7 text-pretty md:text-base'>
            {t(
              'A lower token rate is only useful when the model still meets your quality bar. Compare current prices, test representative requests, and estimate monthly spend before increasing volume.'
            )}
          </p>

          <ul className='border-border/50 mt-8 divide-y border-y'>
            {costSignals.map((signal) => (
              <li
                key={signal}
                className='flex items-center gap-3 py-3 text-sm font-medium'
              >
                <Check className='text-primary size-4 shrink-0' />
                {signal}
              </li>
            ))}
          </ul>

          <Link
            to='/llm-cost-calculator'
            rel={getPublicAppLinkRel('/llm-cost-calculator')}
            className='hover:text-primary focus-visible:ring-ring/40 mt-6 inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none'
          >
            {t('Estimate monthly API cost')}
            <ArrowRight aria-hidden='true' className='size-4' />
          </Link>
        </AnimateInView>

        <AnimateInView animation='scale-in' delay={100}>
          <figure className='border-border/60 bg-background overflow-hidden rounded-2xl border shadow-[0_24px_70px_-40px_rgba(14,116,144,0.45)]'>
            <figcaption className='border-border/50 bg-muted/25 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6'>
              <div>
                <p className='text-sm font-semibold'>
                  {t('Illustrative model-selection decision')}
                </p>
                <p className='text-muted-foreground mt-1 text-[13px] leading-5'>
                  {t('Example only, not a pricing or performance claim')}
                </p>
              </div>
              <span className='border-border/60 bg-background text-muted-foreground rounded-full border px-3 py-1.5 text-[13px] leading-5'>
                {t('One production workload')}
              </span>
            </figcaption>

            <div className='border-border/50 border-b px-5 py-5 sm:px-6'>
              <p className='text-muted-foreground text-[13px] leading-5 font-medium'>
                {t('Decision rule')}
              </p>
              <p className='mt-2 max-w-2xl text-sm leading-6'>
                {t(
                  'Choose the lowest-cost tested model that still meets the workload’s quality, latency, context, and safety requirements.'
                )}
              </p>
            </div>

            <div className='grid sm:grid-cols-2'>
              <div className='border-border/50 border-b p-5 sm:border-r sm:border-b-0 sm:p-6'>
                <div className='flex items-center gap-2 text-sm font-semibold'>
                  <span className='bg-muted text-muted-foreground flex size-6 items-center justify-center rounded-full'>
                    <CircleDollarSign className='size-3.5' />
                  </span>
                  {t('Without comparison')}
                </div>
                <p className='text-muted-foreground mt-5 text-sm leading-7'>
                  {t(
                    'A familiar model handles every request, even when simpler work does not need its price, latency, or context window.'
                  )}
                </p>
                <p className='text-muted-foreground mt-5 flex items-start gap-2 text-[13px] leading-5'>
                  <CircleDollarSign className='mt-0.5 size-3.5 shrink-0' />
                  {t('Cost becomes visible only after usage grows.')}
                </p>
              </div>

              <div className='bg-primary/[0.035] p-5 sm:p-6'>
                <div className='flex items-center gap-2 text-sm font-semibold'>
                  <span className='bg-primary/10 text-primary flex size-6 items-center justify-center rounded-full'>
                    <Scale className='size-3.5' />
                  </span>
                  {t('With LakeLM')}
                </div>
                <p className='text-foreground mt-5 text-sm leading-7'>
                  {t(
                    'Compare listed rates, test a shortlist, and route the workload to the lowest-cost model that passes your own quality checks.'
                  )}
                </p>
                <p className='text-primary mt-5 flex items-start gap-2 text-[13px] leading-5'>
                  <Check className='mt-0.5 size-3.5 shrink-0' />
                  {t('Price and quality are evaluated together.')}
                </p>
              </div>
            </div>
          </figure>
        </AnimateInView>
      </div>
    </section>
  )
}
