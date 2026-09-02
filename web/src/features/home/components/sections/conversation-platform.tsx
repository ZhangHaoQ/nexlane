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
import { BookOpenText, FileText, Gauge, Waypoints } from 'lucide-react'

import { AnimateInView } from '@/components/animate-in-view'
import { HOME_USE_CASE_ITEMS } from '@/lib/home-structured-data'

import { useHomeTranslation } from '../../use-home-translation'

const USE_CASE_ICONS = {
  everyday: FileText,
  production: Gauge,
  'long-form': BookOpenText,
} as const

export function ConversationPlatform() {
  const { t } = useHomeTranslation()

  return (
    <section className='border-border/40 relative z-10 border-y px-6 py-24 md:py-32'>
      <div className='mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20'>
        <AnimateInView className='self-start'>
          <div className='text-primary mb-6 flex size-11 items-center justify-center rounded-xl bg-current/10'>
            <Waypoints className='size-5' />
          </div>
          <h2 className='max-w-lg text-2xl leading-tight font-bold tracking-tight md:text-4xl'>
            {t('One model catalog for different workloads')}
          </h2>
          <p className='text-muted-foreground mt-5 max-w-xl text-sm leading-7 md:text-base'>
            {t(
              'No single model is the cheapest and strongest at everything. LakeLM gives teams one place to compare current prices, context, endpoints, and capabilities before sending production traffic.'
            )}
          </p>

          <div className='border-border/50 mt-8 border-t pt-6'>
            <p className='text-foreground max-w-lg text-sm leading-6 font-medium'>
              {t(
                'Use the same developer workflow for general chat, content, support, long-form conversation, and specialized character experiences.'
              )}
            </p>
          </div>
        </AnimateInView>

        <div className='divide-border/50 border-border/50 divide-y border-y'>
          {HOME_USE_CASE_ITEMS.map((useCase, index) => {
            const Icon = USE_CASE_ICONS[useCase.id]
            return (
              <AnimateInView
                key={useCase.title}
                animation='fade-up'
                delay={index * 90}
                className='grid gap-4 py-7 sm:grid-cols-[48px_1fr] sm:gap-6'
              >
                <div className='bg-muted text-foreground flex size-12 items-center justify-center rounded-xl'>
                  <Icon className='size-5' strokeWidth={1.6} />
                </div>
                <div>
                  <h3 className='text-base font-semibold'>
                    <Link
                      to={useCase.href}
                      className='hover:text-primary focus-visible:ring-ring/40 inline-flex min-h-11 items-center rounded-sm transition-colors focus-visible:ring-2 focus-visible:outline-none'
                    >
                      {t(useCase.title)}
                    </Link>
                  </h3>
                  <p className='text-muted-foreground mt-2 max-w-xl text-sm leading-6'>
                    {t(useCase.description)}
                  </p>
                </div>
              </AnimateInView>
            )
          })}
        </div>
      </div>
    </section>
  )
}
