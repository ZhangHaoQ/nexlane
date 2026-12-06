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
import { useState } from 'react'

import { AnimateInView } from '@/components/animate-in-view'
import { ENDPOINT_TYPES } from '@/features/pricing/constants'
import type { PricingModel } from '@/features/pricing/types'
import type { ModuleLinkPolicy } from '@/lib/nav-modules'
import { getPublicAppLinkRel } from '@/lib/seo'
import { cn } from '@/lib/utils'

import { HOME_FEATURED_MODEL_COUNT, useHomeCatalog } from '../../hooks'
import { useHomeTranslation } from '../../use-home-translation'
import { HomeModelCard } from '../home-model-card'

type CategoryId = 'chat' | 'image' | 'video' | 'embedding'

/** Endpoint types that place a model in each homepage category. */
const CATEGORY_ENDPOINTS: Record<CategoryId, string[]> = {
  chat: [
    ENDPOINT_TYPES.OPENAI,
    ENDPOINT_TYPES.OPENAI_RESPONSE,
    ENDPOINT_TYPES.ANTHROPIC,
    ENDPOINT_TYPES.GEMINI,
  ],
  image: [ENDPOINT_TYPES.IMAGE_GENERATION],
  video: [ENDPOINT_TYPES.OPENAI_VIDEO],
  embedding: [ENDPOINT_TYPES.EMBEDDINGS, ENDPOINT_TYPES.JINA_RERANK],
}

function isInCategory(model: PricingModel, category: CategoryId): boolean {
  return (model.supported_endpoint_types ?? []).some((endpoint) =>
    CATEGORY_ENDPOINTS[category].includes(endpoint)
  )
}

export function FeaturedModels(props: { pricingLinkPolicy: ModuleLinkPolicy }) {
  const { t } = useHomeTranslation()
  const catalog = useHomeCatalog()
  const [selected, setSelected] = useState<CategoryId>('chat')
  if (!props.pricingLinkPolicy.available) return null
  if (catalog.featuredModels.length === 0) return null

  const rel = getPublicAppLinkRel(
    '/pricing',
    !props.pricingLinkPolicy.indexable
  )
  const categories = [
    { id: 'chat' as const, label: t('Chat') },
    { id: 'image' as const, label: t('Image') },
    { id: 'video' as const, label: t('Video') },
    { id: 'embedding' as const, label: t('Embedding') },
  ]
    .map((category) => ({
      ...category,
      models: catalog.models
        .filter((model) => isInCategory(model, category.id))
        .slice(0, HOME_FEATURED_MODEL_COUNT),
    }))
    .filter((category) => category.models.length > 0)
  const active =
    categories.find((category) => category.id === selected) ?? categories[0]
  // Catalogs without endpoint metadata still show the featured selection.
  const models = active?.models ?? catalog.featuredModels

  return (
    <section className='bg-muted/40 relative z-10 px-4 py-20 sm:px-6 md:py-24'>
      <div className='mx-auto max-w-6xl'>
        <AnimateInView className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <h2 className='font-display text-[clamp(1.6rem,3vw,2.25rem)] leading-tight font-bold tracking-tight'>
              {t('Popular models')}
            </h2>
            <p className='text-muted-foreground mt-2 text-sm leading-6'>
              {t('Current rates from the live catalog, per 1M tokens.')}
            </p>
          </div>
          {categories.length > 1 ? (
            <div
              role='group'
              aria-label={t('Model category')}
              className='bg-muted flex flex-wrap gap-1 rounded-full p-1'
            >
              {categories.map((category) => {
                const isActive = category.id === active?.id
                return (
                  <button
                    key={category.id}
                    type='button'
                    aria-pressed={isActive}
                    onClick={() => setSelected(category.id)}
                    className={cn(
                      'focus-visible:ring-ring/40 min-h-10 rounded-full px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-2',
                      isActive
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {category.label}
                  </button>
                )
              })}
            </div>
          ) : null}
        </AnimateInView>

        <ul
          className={cn(
            'mt-8 grid gap-3 sm:grid-cols-2',
            models.length !== 2 && models.length !== 4 && 'lg:grid-cols-3'
          )}
        >
          {models.map((model) => (
            <HomeModelCard key={model.model_name} model={model} rel={rel} />
          ))}
          {models.length > 0 && models.length % 3 === 2 ? (
            <li className='hidden lg:block'>
              <Link
                to='/pricing'
                rel={rel}
                className='border-border/70 bg-card/50 hover:border-primary/40 hover:bg-card focus-visible:ring-ring/40 group flex h-full min-h-40 flex-col justify-between rounded-2xl border border-dashed p-5 transition-all outline-none focus-visible:ring-2'
              >
                <span className='text-muted-foreground text-xs font-medium tracking-wider uppercase'>
                  {t('Full catalog')}
                </span>
                <div>
                  <p className='text-foreground text-base font-semibold'>
                    {t('Explore all models')}
                  </p>
                  <p className='text-muted-foreground mt-1 text-xs leading-5'>
                    {t(
                      'Compare pricing, endpoints, and parameters side by side.'
                    )}
                  </p>
                </div>
                <span className='text-primary inline-flex items-center gap-1.5 text-sm font-semibold'>
                  {t('Browse catalog')}
                  <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
                </span>
              </Link>
            </li>
          ) : null}
        </ul>

        <Link
          to='/pricing'
          rel={rel}
          className='text-primary group mt-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold'
        >
          {t('View all models')}
          <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
        </Link>
      </div>
    </section>
  )
}
