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
import { ArrowRight, BookOpen } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'
import { resolveDocsLink } from '@/lib/constants'
import type { ModuleLinkPolicy } from '@/lib/nav-modules'
import { getPublicAppLinkRel } from '@/lib/seo'
import { cn } from '@/lib/utils'

import { useHomeTranslation } from '../../use-home-translation'
import { HeroTerminalDemo } from '../hero-terminal-demo'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
  pricingLinkPolicy: ModuleLinkPolicy
}

function LakeDepthBackdrop() {
  return (
    <div
      aria-hidden='true'
      className='pointer-events-none absolute inset-0 overflow-hidden'
    >
      <svg
        viewBox='0 0 1440 760'
        preserveAspectRatio='xMidYMid slice'
        className='absolute inset-0 size-full'
      >
        <defs>
          <radialGradient id='lake-hero-depth' cx='78%' cy='42%' r='58%'>
            <stop offset='0' stopColor='#0878ff' stopOpacity='0.13' />
            <stop offset='0.58' stopColor='#0bcad3' stopOpacity='0.055' />
            <stop offset='1' stopColor='#0bcad3' stopOpacity='0' />
          </radialGradient>
        </defs>

        <ellipse
          cx='1160'
          cy='300'
          rx='590'
          ry='510'
          fill='url(#lake-hero-depth)'
        />
        <g
          fill='none'
          stroke='#0bcad3'
          strokeLinecap='round'
          className='dark:opacity-100'
        >
          <path
            d='M894 120C1040 71 1221 94 1402 201'
            strokeWidth='2.5'
            strokeOpacity='0.32'
          />
          <path
            d='M823 202C1025 128 1258 176 1458 319'
            strokeWidth='2'
            strokeOpacity='0.22'
          />
          <path
            d='M782 298C1016 202 1285 283 1472 444'
            strokeWidth='1.8'
            strokeOpacity='0.15'
          />
          <path
            d='M765 408C1014 292 1290 403 1460 564'
            strokeWidth='1.6'
            strokeOpacity='0.1'
          />
          <path
            d='M788 527C1035 396 1285 522 1417 658'
            strokeWidth='1.4'
            strokeOpacity='0.07'
          />
        </g>
      </svg>
    </div>
  )
}

export function Hero(props: HeroProps) {
  const { t } = useHomeTranslation()
  const { status } = useStatus()
  const docsUrl = resolveDocsLink(status?.docs_link as string | undefined)

  const renderDocsButton = () => {
    const isExternal = docsUrl.startsWith('http')
    const className = cn(
      buttonVariants({ variant: 'ghost', size: 'sm' }),
      'text-muted-foreground hover:text-foreground h-11 gap-1.5 px-3 text-sm'
    )
    const content = (
      <>
        <BookOpen className='size-3.5' />
        <span>{t('footer.columns.docs.links.apiDocs')}</span>
      </>
    )

    if (isExternal) {
      return (
        <a
          href={docsUrl}
          target='_blank'
          rel='noopener noreferrer'
          className={className}
        >
          {content}
        </a>
      )
    }

    return (
      <Link to={docsUrl} className={className}>
        {content}
      </Link>
    )
  }

  return (
    <section className='border-border/40 relative isolate z-10 overflow-hidden border-b px-6 pt-28 pb-20 md:pt-32 md:pb-24 lg:pt-36 lg:pb-28'>
      <LakeDepthBackdrop />
      <div className='relative mx-auto grid max-w-6xl grid-cols-1 items-start gap-16 lg:grid-cols-12 lg:gap-8'>
        {/* Left Column */}
        <div className='flex flex-col items-start text-left lg:col-span-6'>
          {/* Pill Badge */}
          <div
            className='landing-animate-fade-up mb-5 inline-flex items-center gap-1.5 rounded-full border border-cyan-500/25 bg-cyan-500/[0.06] px-3 py-1.5 text-sm font-medium text-cyan-800 dark:text-cyan-200'
            style={{ animationDelay: '0ms' }}
          >
            <span className='relative flex size-1.5'>
              <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-500/45' />
              <span className='relative inline-flex size-1.5 rounded-full bg-cyan-500' />
            </span>
            <span>{t('AI model API with transparent pricing')}</span>
          </div>

          <h1
            className='landing-animate-fade-up text-[clamp(2rem,4vw,3rem)] leading-[1.15] font-bold tracking-tight'
            style={{ animationDelay: '60ms' }}
          >
            {t('Reliable AI models.')}
            <br />{' '}
            <span className='text-cyan-700 dark:text-cyan-300'>
              {t('Practical API pricing.')}
            </span>
          </h1>

          <p
            className='landing-animate-fade-up text-muted-foreground mt-5 max-w-md text-[14px] leading-relaxed'
            style={{ animationDelay: '120ms' }}
          >
            {t(
              'Compare current token rates, choose the right model for each workload, and manage API keys, usage, and billing in one place.'
            )}
          </p>

          <div
            className='landing-animate-fade-up mt-8 flex flex-wrap items-center gap-2'
            style={{ animationDelay: '180ms' }}
          >
            {props.isAuthenticated ? (
              <>
                <Link
                  to='/dashboard'
                  rel={getPublicAppLinkRel('/dashboard')}
                  className={cn(
                    buttonVariants(),
                    'group h-11 gap-1.5 px-4 text-sm'
                  )}
                >
                  {t('Dashboard')}
                  <ArrowRight className='size-3.5 transition-transform group-hover:translate-x-0.5' />
                </Link>
                {renderDocsButton()}
              </>
            ) : (
              <>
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
                {renderDocsButton()}
              </>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div
          className='landing-animate-fade-up flex w-full justify-center lg:col-span-6'
          style={{ animationDelay: '300ms' }}
        >
          <HeroTerminalDemo className='mt-4 lg:mt-0' />
        </div>
      </div>
    </section>
  )
}
