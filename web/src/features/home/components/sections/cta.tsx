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
import { ArrowRight } from 'lucide-react'

import { AnimateInView } from '@/components/animate-in-view'
import { buttonVariants } from '@/components/ui/button'
import type { ModuleLinkPolicy } from '@/lib/nav-modules'
import { getPublicAppLinkRel } from '@/lib/seo'
import { cn } from '@/lib/utils'

import { useHomeTranslation } from '../../use-home-translation'

interface CTAProps {
  className?: string
  isAuthenticated?: boolean
  pricingLinkPolicy: ModuleLinkPolicy
}

export function CTA(props: CTAProps) {
  const { t } = useHomeTranslation()

  if (props.isAuthenticated) return null

  return (
    <section className='relative z-10 px-6 py-20 md:py-28'>
      <AnimateInView
        className='mx-auto max-w-lg text-center'
        animation='scale-in'
      >
        <h2 className='text-2xl leading-tight font-bold tracking-tight md:text-3xl'>
          {t('Spend less on model traffic')}
          <br />{' '}
          <span className='text-foreground/70'>
            {t('without lowering your quality bar')}
          </span>
        </h2>
        <p className='text-muted-foreground mx-auto mt-4 max-w-sm text-sm leading-relaxed'>
          {t(
            'Compare current rates, test representative requests, and start with a model that fits both your workload and budget.'
          )}
        </p>
        <div className='mt-6 flex flex-wrap items-center justify-center gap-2'>
          {props.pricingLinkPolicy.available ? (
            <Link
              to='/pricing'
              rel={getPublicAppLinkRel(
                '/pricing',
                !props.pricingLinkPolicy.indexable
              )}
              className={cn(
                buttonVariants(),
                'group h-11 gap-1.5 px-4 text-sm'
              )}
            >
              {t('Compare model prices')}
              <ArrowRight className='size-3.5 transition-transform group-hover:translate-x-0.5' />
            </Link>
          ) : null}
          <Link
            to='/sign-up'
            rel={getPublicAppLinkRel('/sign-up')}
            className={cn(
              buttonVariants(
                props.pricingLinkPolicy.available
                  ? { variant: 'outline', size: 'sm' }
                  : undefined
              ),
              'h-11 px-4 text-sm'
            )}
          >
            {t('Create account')}
          </Link>
        </div>
      </AnimateInView>
    </section>
  )
}
