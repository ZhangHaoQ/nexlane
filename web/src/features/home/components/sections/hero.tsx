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
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Check, Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { LaneField } from '@/components/brand'
import { buttonVariants } from '@/components/ui/button'
import { getModelDisplayName } from '@/features/pricing/lib/model-display-name'
import type { ModuleLinkPolicy } from '@/lib/nav-modules'
import { getPublicAppLinkRel } from '@/lib/seo'
import { cn } from '@/lib/utils'

import { useHomeCatalog } from '../../hooks'
import { useHomeTranslation } from '../../use-home-translation'
import { HeroAnnouncement } from '../hero-announcement'

interface HeroProps {
  className?: string
  isAuthenticated?: boolean
  pricingLinkPolicy: ModuleLinkPolicy
}

const PRIMARY_BUTTON = 'group h-12 gap-2 rounded-full px-7 text-[15px]'
const SECONDARY_BUTTON = 'h-12 gap-2 rounded-full px-6 text-[15px]'
const POPULAR_MODEL_COUNT = 3
const ECOSYSTEM_TOOLS = [
  'OpenAI SDK',
  'Anthropic SDK',
  'Gemini SDK',
  'Claude Code',
  'Cursor',
] as const

export function Hero(props: HeroProps) {
  const { t } = useHomeTranslation()
  const navigate = useNavigate()
  const catalog = useHomeCatalog()
  const [query, setQuery] = useState('')
  const canBrowse = props.pricingLinkPolicy.available
  const pricingRel = getPublicAppLinkRel(
    '/pricing',
    !props.pricingLinkPolicy.indexable
  )
  const accountHref = props.isAuthenticated ? '/dashboard' : '/sign-up'
  const popularModels = catalog.featuredModels.slice(0, POPULAR_MODEL_COUNT)
  const proofPoints = [
    t('Pay as you go'),
    t('Keep your existing SDK'),
    t('One balance for every provider'),
  ]

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const search = query.trim()
    navigate({ to: '/pricing', search: search ? { search } : {} })
  }

  return (
    <section
      className={cn(
        'relative isolate z-10 overflow-hidden px-4 pt-24 pb-16 sm:px-6 md:pt-32 md:pb-24',
        props.className
      )}
    >
      <LaneField glow className='-z-10' />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(color-mix(in_oklab,var(--foreground)_13%,transparent)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_42%,black_30%,transparent_100%)] [background-size:20px_20px]'
      />
      <div className='landing-animate-fade-up mx-auto flex max-w-3xl flex-col items-center text-center'>
        <HeroAnnouncement
          eyebrow={t('Works with OpenAI, Anthropic and Gemini SDKs')}
        />

        <h1 className='font-display mt-6 text-[clamp(2.75rem,7vw,5rem)] leading-[1.02] font-bold tracking-[-0.025em] text-balance'>
          <span className='block'>{t('One API key.')}</span>
          <span className='text-primary block'>{t('Every model.')}</span>
        </h1>

        {canBrowse ? (
          <form
            role='search'
            onSubmit={handleSearch}
            className='mt-8 w-full max-w-2xl'
          >
            <div className='bg-card/95 focus-within:border-primary/50 focus-within:ring-primary/15 mx-auto flex max-w-xl items-center gap-2 rounded-full border border-border/80 p-1.5 pl-5 shadow-[0_12px_32px_-16px_rgb(0_0_0/0.18),inset_0_1px_0_color-mix(in_oklab,var(--foreground)_6%,transparent)] backdrop-blur-sm transition focus-within:ring-4'>
              <Search
                aria-hidden='true'
                className='text-muted-foreground size-5 shrink-0'
              />
              <label htmlFor='home-model-search' className='sr-only'>
                {t('Search models')}
              </label>
              <input
                id='home-model-search'
                type='search'
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Search models...')}
                className='placeholder:text-muted-foreground/80 min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none'
              />
              <button
                type='submit'
                className={cn(
                  buttonVariants(),
                  'h-11 shrink-0 rounded-full px-5 text-sm'
                )}
              >
                {t('Search')}
              </button>
            </div>
            {popularModels.length > 0 ? (
              <div className='text-muted-foreground mt-3.5 flex flex-wrap items-center justify-center gap-1.5 text-xs'>
                <span className='mr-0.5'>{t('Popular:')}</span>
                {popularModels.map((model) => (
                  <Link
                    key={model.model_name}
                    to='/pricing/$modelId'
                    params={{ modelId: model.model_name }}
                    rel={pricingRel}
                    className='bg-card/85 text-foreground/85 hover:bg-muted hover:text-foreground focus-visible:ring-ring/40 inline-flex min-h-7 items-center rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap shadow-[inset_0_0_0_0.5px_var(--border)] transition-colors outline-none focus-visible:ring-2'
                  >
                    {getModelDisplayName(model.model_name)}
                  </Link>
                ))}
              </div>
            ) : null}
          </form>
        ) : null}

        <div className='mt-8 flex flex-wrap items-center justify-center gap-3'>
          <Link
            to={accountHref}
            rel={getPublicAppLinkRel(accountHref)}
            className={cn(buttonVariants(), PRIMARY_BUTTON)}
          >
            {props.isAuthenticated ? t('Open console') : t('Get started free')}
            <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
          </Link>
          {canBrowse ? (
            <Link
              to='/pricing'
              rel={pricingRel}
              className={cn(
                buttonVariants({ variant: 'outline' }),
                SECONDARY_BUTTON
              )}
            >
              {t('Browse models')}
            </Link>
          ) : null}
        </div>

        <ul className='text-muted-foreground mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm'>
          {proofPoints.map((point) => (
            <li key={point} className='flex items-center gap-1.5'>
              <Check aria-hidden='true' className='text-primary size-4' />
              {point}
            </li>
          ))}
        </ul>

        <div className='mt-7 flex flex-wrap items-center justify-center gap-1.5'>
          <span className='text-muted-foreground mr-1 text-[11px] font-medium tracking-[0.08em] uppercase'>
            {t('Compatible with')}
          </span>
          {ECOSYSTEM_TOOLS.map((tool) => (
            <span
              key={tool}
              className='bg-card/70 text-muted-foreground inline-flex h-6 items-center rounded-md px-2 font-mono text-[11px] shadow-[inset_0_0_0_0.5px_var(--border)]'
            >
              {tool}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
