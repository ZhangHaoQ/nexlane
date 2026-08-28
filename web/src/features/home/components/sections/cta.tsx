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
import { useTranslation } from 'react-i18next'

import { AnimateInView } from '@/components/animate-in-view'
import { Button } from '@/components/ui/button'

interface CTAProps {
  className?: string
  isAuthenticated?: boolean
}

export function CTA(props: CTAProps) {
  const { t } = useTranslation()

  if (props.isAuthenticated) return null

  return (
    <section className='relative z-10 px-6 py-20 md:py-28'>
      <AnimateInView
        className='mx-auto max-w-lg text-center'
        animation='scale-in'
      >
        <h2 className='text-2xl leading-tight font-bold tracking-tight md:text-3xl'>
          {t('Ready to simplify your')}
          <br />
          <span className='text-foreground/70'>{t('AI integration?')}</span>
        </h2>
        <p className='text-muted-foreground mx-auto mt-4 max-w-sm text-[13px] leading-relaxed'>
          {t(
            'Deploy your own gateway and start routing requests through your configured upstream services.'
          )}
        </p>
        <div className='mt-6 flex items-center justify-center gap-2'>
          <Button
            className='group h-8 gap-1.5 px-3 text-[13px]'
            render={<Link to='/sign-up' />}
          >
            {t('Get Started')}
            <ArrowRight className='size-3.5 transition-transform group-hover:translate-x-0.5' />
          </Button>
          <Button
            variant='outline'
            size='sm'
            className='h-8 px-3 text-[13px]'
            render={<Link to='/pricing' />}
          >
            {t('View Pricing')}
          </Button>
        </div>
      </AnimateInView>
    </section>
  )
}
