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
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { getLobeIcon } from '@/lib/lobe-icon'
import { cn } from '@/lib/utils'

import { isDynamicPricingModel } from '../lib/dynamic-price'
import { getModelDisplayName } from '../lib/model-display-name'
import { isTokenBasedModel } from '../lib/model-helpers'
import { formatPrice } from '../lib/price'
import { getVendorAccent } from '../lib/vendor-accent'
import type { PricingModel, TokenUnit } from '../types'

const MAX_SLIDES = 4
const ROTATE_MS = 6000

export interface FeaturedCarouselProps {
  models: PricingModel[]
  tokenUnit: TokenUnit
  showRechargePrice: boolean
  priceRate: number
  usdExchangeRate: number
  className?: string
}

/**
 * Hero carousel above the catalog. Slides are the newest models in the
 * catalog (release date, then most recently added), so it never shows
 * anything the catalog does not actually serve.
 */
export function FeaturedCarousel(props: FeaturedCarouselProps) {
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  const slides = useMemo(
    () =>
      [...props.models]
        .sort(
          (a, b) =>
            (b.release_date ?? '').localeCompare(a.release_date ?? '') ||
            b.id - a.id
        )
        .slice(0, MAX_SLIDES),
    [props.models]
  )
  const total = slides.length
  const active = total > 0 ? index % total : 0

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(query.matches)
    const onChange = (event: MediaQueryListEvent) =>
      setReducedMotion(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (total < 2 || paused || reducedMotion) return
    const timer = window.setTimeout(
      () => setIndex((value) => (value + 1) % total),
      ROTATE_MS
    )
    return () => window.clearTimeout(timer)
  }, [active, total, paused, reducedMotion])

  if (total === 0) return null

  const go = (next: number) => setIndex((next + total) % total)
  const unitLabel = props.tokenUnit === 'K' ? '/1K' : '/1M'

  return (
    <section
      aria-roledescription='carousel'
      style={
        {
          '--card-accent': getVendorAccent(
            slides[active]?.vendor_name,
            slides[active]?.icon || slides[active]?.vendor_icon
          ),
        } as CSSProperties
      }
      aria-label={t('Featured models')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className={cn(
        'bg-card relative isolate h-56 overflow-hidden rounded-2xl shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.04)]',
        props.className
      )}
    >
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(90%_130%_at_100%_0%,color-mix(in_oklab,var(--card-accent)_28%,transparent),transparent_62%),radial-gradient(60%_90%_at_0%_100%,color-mix(in_oklab,var(--card-accent)_10%,transparent),transparent_70%)] transition-[background] duration-700'
      />

      {slides.map((model, slideIndex) => {
        const isActive = slideIndex === active
        const iconKey = model.icon || model.vendor_icon
        const description =
          model.description?.trim() || model.vendor_description?.trim()
        const showTokenPrice =
          isTokenBasedModel(model) && !isDynamicPricingModel(model)
        const price = (type: 'input' | 'output') =>
          formatPrice(
            model,
            type,
            props.tokenUnit,
            props.showRechargePrice,
            props.priceRate,
            props.usdExchangeRate
          )

        return (
          <div
            key={model.model_name}
            role='group'
            aria-roledescription='slide'
            aria-label={t('{{index}} of {{total}}', {
              index: slideIndex + 1,
              total,
            })}
            aria-hidden={!isActive}
            inert={!isActive}
            className={cn(
              'absolute inset-0 flex items-center gap-8 p-6 transition-[opacity,transform] ease-out motion-reduce:transition-none sm:p-8',
              isActive
                ? 'translate-x-0 opacity-100 delay-150 duration-500'
                : 'pointer-events-none -translate-x-2 opacity-0 duration-200'
            )}
          >
            <div className='flex min-w-0 flex-1 flex-col'>
              <span className='inline-flex w-fit items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--card-accent)_16%,transparent)] px-2.5 py-0.5 text-[11.5px] font-medium text-[color-mix(in_oklab,var(--card-accent)_70%,var(--foreground))]'>
                <Sparkles aria-hidden='true' className='size-3' />
                {t('Featured')}
                {model.vendor_name ? (
                  <span className='opacity-70'>· {model.vendor_name}</span>
                ) : null}
              </span>
              <h2 className='mt-3 truncate text-2xl leading-tight font-semibold tracking-[-0.02em] sm:text-[1.75rem]'>
                {getModelDisplayName(model.model_name)}
              </h2>
              {description ? (
                <p className='text-muted-foreground mt-2 line-clamp-2 max-w-2xl text-sm leading-6'>
                  {description}
                </p>
              ) : null}
              <div className='mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4'>
                {showTokenPrice ? (
                  <p className='text-muted-foreground text-[13px] tabular-nums'>
                    {t('Input')}{' '}
                    <span className='text-foreground font-semibold'>
                      {price('input')}
                    </span>
                    <span className='mx-2 opacity-40'>/</span>
                    {t('Output')}{' '}
                    <span className='text-foreground font-semibold'>
                      {price('output')}
                    </span>
                    <span className='ms-1 text-xs opacity-70'>{unitLabel}</span>
                  </p>
                ) : null}
                <Link
                  to='/pricing/$modelId'
                  params={{ modelId: model.model_name }}
                  className='text-foreground hover:text-primary focus-visible:ring-ring/40 group inline-flex min-h-11 items-center gap-1.5 rounded-md text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 sm:min-h-8'
                >
                  {t('View model')}
                  <ArrowRight
                    aria-hidden='true'
                    className='size-3.5 transition-transform group-hover:translate-x-0.5'
                  />
                </Link>
              </div>
            </div>

            <div
              aria-hidden='true'
              className='bg-background/60 hidden size-32 shrink-0 items-center justify-center rounded-[28px] shadow-[0_0_0_0.5px_var(--border),0_20px_40px_-20px_color-mix(in_oklab,var(--card-accent)_60%,transparent)] backdrop-blur md:flex lg:me-14'
            >
              {iconKey ? (
                getLobeIcon(iconKey, 64)
              ) : (
                <span className='text-muted-foreground text-4xl font-bold'>
                  {model.model_name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
          </div>
        )
      })}

      {total > 1 ? (
        <div className='absolute end-4 bottom-4 flex items-center gap-1 sm:end-6 sm:bottom-5'>
          <div className='me-1 flex items-center gap-1'>
            {slides.map((model, slideIndex) => (
              <button
                key={model.model_name}
                type='button'
                onClick={() => go(slideIndex)}
                aria-label={t('Go to slide {{index}}', {
                  index: slideIndex + 1,
                })}
                aria-current={slideIndex === active}
                className='focus-visible:ring-ring/40 flex h-6 items-center rounded-full px-0.5 outline-none focus-visible:ring-2'
              >
                <span
                  className={cn(
                    'block h-1.5 rounded-full transition-all duration-300',
                    slideIndex === active
                      ? 'bg-foreground w-5'
                      : 'bg-foreground/25 hover:bg-foreground/45 w-1.5'
                  )}
                />
              </button>
            ))}
          </div>
          <button
            type='button'
            onClick={() => go(active - 1)}
            aria-label={t('Previous slide')}
            className='text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] focus-visible:ring-ring/40 inline-flex size-8 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2'
          >
            <ChevronLeft aria-hidden='true' className='size-4' />
          </button>
          <button
            type='button'
            onClick={() => go(active + 1)}
            aria-label={t('Next slide')}
            className='text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] focus-visible:ring-ring/40 inline-flex size-8 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2'
          >
            <ChevronRight aria-hidden='true' className='size-4' />
          </button>
        </div>
      ) : null}
    </section>
  )
}
