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
import { ArrowRight, Settings, Zap, BarChart3 } from 'lucide-react'

import { AnimateInView } from '@/components/animate-in-view'
import { HOME_WORKFLOW_ITEMS } from '@/lib/home-structured-data'
import type { ModuleLinkPolicy } from '@/lib/nav-modules'
import { getPublicAppLinkRel } from '@/lib/seo'

import { useHomeTranslation } from '../../use-home-translation'

const WORKFLOW_ICONS = {
  compare: Settings,
  access: Zap,
  test: BarChart3,
} as const

export function HowItWorks(props: { pricingLinkPolicy: ModuleLinkPolicy }) {
  const { t } = useHomeTranslation()

  const steps = HOME_WORKFLOW_ITEMS.map((item, index) => {
    const Icon = WORKFLOW_ICONS[item.id]
    return {
      ...item,
      num: String(index + 1),
      title: t(item.title),
      desc: t(item.description),
      icon: <Icon className='size-6' strokeWidth={1.5} />,
    }
  })

  return (
    <section className='border-border/40 relative z-10 border-t px-6 py-24 md:py-32'>
      <div className='mx-auto max-w-6xl'>
        <AnimateInView className='mb-16 text-center md:mb-20'>
          <h2 className='text-2xl font-bold tracking-tight md:text-3xl'>
            {t('From price comparison to production usage')}
          </h2>
        </AnimateInView>

        <div className='grid gap-8 md:grid-cols-3 md:gap-12'>
          {steps.map((step, i) => (
            <AnimateInView
              key={step.num}
              delay={i * 150}
              animation='fade-up'
              className='relative flex flex-col items-center text-center'
            >
              <div className='relative mb-6'>
                <div className='text-muted-foreground border-border/50 bg-muted/30 flex size-16 items-center justify-center rounded-2xl border transition-colors'>
                  {step.icon}
                </div>
                <div className='bg-foreground text-background absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full text-xs font-bold'>
                  {step.num}
                </div>
              </div>
              <h3 className='text-base font-semibold'>
                {step.id === 'compare' && !props.pricingLinkPolicy.available ? (
                  <span className='inline-flex min-h-11 items-center'>
                    {step.title}
                  </span>
                ) : (
                  <Link
                    to={step.href}
                    rel={getPublicAppLinkRel(
                      step.href,
                      step.id === 'compare' &&
                        !props.pricingLinkPolicy.indexable
                    )}
                    className='hover:text-primary focus-visible:ring-ring/40 group inline-flex min-h-11 items-center gap-1.5 rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none'
                  >
                    {step.title}
                    <ArrowRight
                      aria-hidden='true'
                      className='size-3.5 transition-transform group-hover:translate-x-0.5'
                    />
                  </Link>
                )}
              </h3>
              <p className='text-muted-foreground max-w-[240px] text-sm leading-relaxed'>
                {step.desc}
              </p>
            </AnimateInView>
          ))}
        </div>
      </div>
    </section>
  )
}
