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
import { useStatus } from '@/hooks/use-status'
import { resolveDocsLink } from '@/lib/constants'
import { getPublicAppLinkRel } from '@/lib/seo'
import { cn } from '@/lib/utils'

import { useHomeTranslation } from '../../use-home-translation'

interface CTAProps {
  className?: string
  isAuthenticated?: boolean
}

const BUTTON_CLASS =
  'focus-visible:ring-primary-foreground/60 inline-flex h-12 items-center gap-2 rounded-full px-7 text-[15px] font-semibold transition-colors outline-none focus-visible:ring-2'

export function CTA(props: CTAProps) {
  const { t } = useHomeTranslation()
  const { status } = useStatus()
  const docsUrl = resolveDocsLink(status?.docs_link as string | undefined)
  const keyHref = props.isAuthenticated ? '/keys' : '/sign-up'
  const docsClassName = cn(
    BUTTON_CLASS,
    'border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10 border'
  )

  return (
    <section
      className={cn(
        'relative z-10 px-4 pt-8 pb-20 sm:px-6 md:pb-28',
        props.className
      )}
    >
      <AnimateInView
        animation='scale-in'
        className='bg-primary text-primary-foreground mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 rounded-[2rem] px-6 py-12 md:px-12 md:py-16'
      >
        <div className='max-w-2xl'>
          <h2 className='font-display text-[clamp(1.9rem,3.6vw,2.75rem)] leading-tight font-bold tracking-tight text-balance'>
            {t('All models. One balance.')}
          </h2>
          <p className='text-primary-foreground/80 mt-3 text-base leading-7 md:text-lg'>
            {t('Create an account to get started. No credit card required.')}
          </p>
        </div>
        <div className='flex flex-wrap gap-3'>
          <Link
            to={keyHref}
            rel={getPublicAppLinkRel(keyHref)}
            className={cn(
              BUTTON_CLASS,
              'bg-background text-foreground hover:bg-background/90 group'
            )}
          >
            {t('Get your API key')}
            <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
          </Link>
          {docsUrl.startsWith('http') ? (
            <a
              href={docsUrl}
              target='_blank'
              rel='noopener noreferrer'
              className={docsClassName}
            >
              {t('Read the docs')}
            </a>
          ) : (
            <Link to={docsUrl} className={docsClassName}>
              {t('Read the docs')}
            </Link>
          )}
        </div>
      </AnimateInView>
    </section>
  )
}
