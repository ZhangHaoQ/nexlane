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
import { CherryStudio } from '@lobehub/icons'
import { Link } from '@tanstack/react-router'
import { ArrowRight, BookOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'

import { HeroTerminalDemo } from '../hero-terminal-demo'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
}

const MoreIcon = () => (
  <svg
    className='text-muted-foreground/50 size-5 shrink-0'
    viewBox='0 0 24 24'
    fill='none'
  >
    <circle cx='6' cy='12' r='1.5' fill='currentColor' />
    <circle cx='12' cy='12' r='1.5' fill='currentColor' />
    <circle cx='18' cy='12' r='1.5' fill='currentColor' />
  </svg>
)

export function Hero(props: HeroProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const docsUrl =
    (status?.docs_link as string | undefined) || 'https://docs.newapi.pro'

  const renderDocsButton = () => {
    const isExternal = docsUrl.startsWith('http')
    return (
      <Button
        variant='ghost'
        size='sm'
        className='text-muted-foreground hover:text-foreground h-8 gap-1.5 px-2.5 text-[13px]'
        render={
          isExternal ? (
            <a href={docsUrl} target='_blank' rel='noopener noreferrer' />
          ) : (
            <Link to={docsUrl} />
          )
        }
      >
        <BookOpen className='size-3.5' />
        <span>{t('Docs')}</span>
      </Button>
    )
  }

  return (
    <section className='relative z-10 px-6 pt-28 pb-20 md:pt-32 md:pb-24 lg:pt-36 lg:pb-28'>
      <div className='mx-auto grid max-w-6xl grid-cols-1 items-start gap-16 lg:grid-cols-12 lg:gap-8'>
        {/* Left Column */}
        <div className='flex flex-col items-start text-left lg:col-span-6'>
          {/* Pill Badge */}
          <div
            className='landing-animate-fade-up border-border/60 bg-muted/50 text-muted-foreground mb-5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium opacity-0'
            style={{ animationDelay: '0ms' }}
          >
            <span className='relative flex size-1.5'>
              <span className='bg-primary/50 absolute inline-flex h-full w-full animate-ping rounded-full' />
              <span className='bg-primary relative inline-flex size-1.5 rounded-full' />
            </span>
            <span>{t('AI Application Infrastructure')}</span>
          </div>

          <h1
            className='landing-animate-fade-up text-[clamp(2rem,4vw,3rem)] leading-[1.15] font-bold tracking-tight opacity-0'
            style={{ animationDelay: '60ms' }}
          >
            {t('Unified API Gateway')}
            <br />
            <span className='text-foreground/80'>{t('for AI Models')}</span>
          </h1>

          <p
            className='landing-animate-fade-up text-muted-foreground mt-5 max-w-md text-[14px] leading-relaxed opacity-0'
            style={{ animationDelay: '120ms' }}
          >
            {t(
              'Access a vast selection of models via a standard, unified API protocol. Power AI applications, manage digital assets, and connect the future.'
            )}
          </p>

          <div
            className='landing-animate-fade-up mt-8 flex flex-wrap items-center gap-2 opacity-0'
            style={{ animationDelay: '180ms' }}
          >
            {props.isAuthenticated ? (
              <>
                <Button
                  className='group h-8 gap-1.5 px-3 text-[13px]'
                  render={<Link to='/dashboard' />}
                >
                  {t('Dashboard')}
                  <ArrowRight className='size-3.5 transition-transform group-hover:translate-x-0.5' />
                </Button>
                {renderDocsButton()}
              </>
            ) : (
              <>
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
                  {t('Pricing')}
                </Button>
                {renderDocsButton()}
              </>
            )}
          </div>

          {/* Supported Apps */}
          <div
            className='landing-animate-fade-up mt-10 w-full max-w-md opacity-0'
            style={{ animationDelay: '240ms' }}
          >
            <div className='mb-4 flex flex-col gap-1'>
              <span className='text-muted-foreground/50 text-[10px] font-bold tracking-[0.15em] uppercase'>
                {t('Supported Applications')}
              </span>
              <p className='text-muted-foreground/60 text-xs leading-relaxed'>
                {t(
                  "Works with popular AI clients through LakeLM's unified API."
                )}
              </p>
            </div>
            <div className='flex flex-wrap items-center gap-3'>
              <a
                href='https://cherry-ai.com'
                target='_blank'
                rel='noopener noreferrer'
                className='group border-border/40 bg-muted/30 text-foreground/70 hover:border-border hover:bg-muted hover:text-foreground inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors'
              >
                <CherryStudio.Color size={18} className='shrink-0' />
                <span>Cherry Studio</span>
              </a>
              <a
                href='https://ccswitch.io'
                target='_blank'
                rel='noopener noreferrer'
                className='group border-border/40 bg-muted/30 text-foreground/70 hover:border-border hover:bg-muted hover:text-foreground inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors'
              >
                <span className='bg-primary/10 text-primary flex size-[18px] shrink-0 items-center justify-center rounded-sm text-[8px] font-bold'>
                  CC
                </span>
                <span>CC Switch</span>
              </a>
              <div className='border-border/40 bg-muted/30 text-muted-foreground inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium'>
                <MoreIcon />
                <span>{t('More')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div
          className='landing-animate-fade-up flex w-full justify-center opacity-0 lg:col-span-6'
          style={{ animationDelay: '300ms' }}
        >
          <HeroTerminalDemo className='mt-4 lg:mt-0' />
        </div>
      </div>
    </section>
  )
}
