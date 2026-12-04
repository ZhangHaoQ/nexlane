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
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'

import { LaneField } from '@/components/brand'
import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { PublicPageTransition } from '@/components/public-page-transition'
import { StructuredData } from '@/components/structured-data'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { usePromiseRetry } from '@/hooks/use-promise-retry'
import { normalizeInterfaceLanguage, toIntlLocale } from '@/i18n/languages'
import { localizeStructuredFAQItems } from '@/lib/core-page-structured-data'
import { getModuleLinkPolicy, type ModuleAccess } from '@/lib/nav-modules'
import {
  createRankingsStructuredData,
  RANKINGS_FAQ_ITEMS,
  RANKINGS_STRUCTURED_CONTENT,
} from '@/lib/rankings-structured-data'
import { SITE_LANGUAGE } from '@/lib/site-identity'
import { cn } from '@/lib/utils'

import { RankingsError } from './components/rankings-error'
import { RankingsHero } from './components/rankings-hero'
import { useRankings } from './hooks/use-rankings'
import { formatRankingCoverage } from './lib'
import type { RankingPeriod } from './types'

const VALID_PERIODS = new Set<RankingPeriod>(['today', 'week', 'month', 'year'])
const PERIOD_LABEL_KEYS: Record<RankingPeriod, string> = {
  today: 'Today',
  week: 'Week',
  month: 'Month',
  year: 'Year',
}

const RankingsSnapshotSections = lazy(() =>
  import('./components/rankings-snapshot-sections').then((module) => ({
    default: module.RankingsSnapshotSections,
  }))
)

export function Rankings(props: { pricingAccess: ModuleAccess }) {
  const { t, i18n } = useTranslation()
  const search = useSearch({ from: '/rankings/' })
  const navigate = useNavigate()
  const rankingsFaqItems = localizeStructuredFAQItems(
    RANKINGS_FAQ_ITEMS,
    (value) => t(value)
  )
  const faqLanguage =
    toIntlLocale(
      normalizeInterfaceLanguage(i18n.resolvedLanguage || i18n.language)
    ) || 'en'
  const period: RankingPeriod = VALID_PERIODS.has(
    search.period as RankingPeriod
  )
    ? (search.period as RankingPeriod)
    : 'week'

  const rankingsQuery = useRankings(period)
  const rankingsRetry = usePromiseRetry(rankingsQuery.refetch)
  const snapshot = rankingsQuery.data?.data
  const preserveServerStructuredData =
    rankingsQuery.isLoading &&
    !rankingsRetry.isRetrying &&
    faqLanguage === SITE_LANGUAGE
  const pricingLinkPolicy = getModuleLinkPolicy(props.pricingAccess)
  const structuredData = createRankingsStructuredData(
    rankingsFaqItems,
    faqLanguage,
    snapshot?.models.map((model) => model.model_name) ?? [],
    period,
    `${t('Nexlane Model Usage Snapshot')} · ${t(PERIOD_LABEL_KEYS[period])}`,
    pricingLinkPolicy.indexable,
    {
      name: t(RANKINGS_STRUCTURED_CONTENT.page.name),
      description: t(RANKINGS_STRUCTURED_CONTENT.page.description),
      breadcrumbName: t(RANKINGS_STRUCTURED_CONTENT.page.breadcrumbName),
    }
  )
  const coverageLabel = snapshot
    ? formatRankingCoverage(
        snapshot.models_history.points,
        period,
        i18n.resolvedLanguage || i18n.language || 'en'
      )
    : null

  let rankingsContent: React.ReactNode
  if (rankingsQuery.isLoading && !rankingsRetry.isRetrying) {
    rankingsContent = <RankingsLoading />
  } else if (!snapshot || rankingsRetry.isRetrying) {
    rankingsContent = (
      <RankingsError
        message={t(
          'Live rankings are temporarily unavailable. Try again in a moment.'
        )}
        isRetrying={rankingsRetry.isRetrying}
        onRetry={() => void rankingsRetry.retry()}
      />
    )
  } else {
    rankingsContent = (
      <Suspense fallback={<RankingsLoading />}>
        <RankingsSnapshotSections
          snapshot={snapshot}
          period={period}
          pricingAccess={props.pricingAccess}
        />
      </Suspense>
    )
  }

  const handlePeriodChange = (next: RankingPeriod) => {
    navigate({
      to: '/rankings',
      search: (prev) => ({ ...prev, period: next }),
    })
  }

  return (
    <PublicLayout showMainContainer={false}>
      <main id='main-content' tabIndex={-1} className='relative outline-none'>
        <StructuredData
          id='nexlane-page-structured-data'
          data={structuredData}
          preserveExisting={preserveServerStructuredData}
        />
        <LaneField
          glow
          className='h-[32rem] [mask-image:linear-gradient(to_bottom,black_40%,transparent_100%)] opacity-70'
        />
        <PublicPageTransition className='relative mx-auto w-full max-w-[1280px] space-y-8 px-3 pt-20 pb-10 sm:px-6 sm:pt-24 sm:pb-12 xl:px-8'>
          <RankingsHero
            period={period}
            coverageLabel={coverageLabel}
            onPeriodChange={handlePeriodChange}
          />

          {rankingsContent}

          <RankingsGuide pricingAccess={props.pricingAccess} />
          <RankingsFAQ items={rankingsFaqItems} />
        </PublicPageTransition>
      </main>
      <Footer />
    </PublicLayout>
  )
}

function RankingsFAQ(props: {
  items: readonly { question: string; answer: string }[]
}) {
  const { t } = useTranslation()

  return (
    <section className='border-border/50 border-t pt-10 pb-4'>
      <div className='max-w-4xl'>
        <h2 className='font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight'>
          {t('AI model ranking questions')}
        </h2>
        <p className='text-muted-foreground mt-3 max-w-2xl text-sm leading-7'>
          {t(
            'Read rankings as usage evidence, then combine them with pricing, model details, and your own conversation tests.'
          )}
        </p>

        <div className='border-border/70 mt-7 border-y'>
          {props.items.map((item) => (
            <details
              key={item.question}
              className='group border-border/70 border-b last:border-b-0'
            >
              <summary className='flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-left text-sm font-semibold marker:content-none sm:text-base [&::-webkit-details-marker]:hidden'>
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden='true'
                  className='text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none'
                />
              </summary>
              <p className='text-muted-foreground max-w-3xl pb-5 text-sm leading-7'>
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function RankingsLoading() {
  const { t } = useTranslation()

  return (
    <div
      role='status'
      aria-live='polite'
      aria-busy='true'
      className='space-y-6'
    >
      <span className='sr-only'>{t('Loading...')}</span>
      <Skeleton className='h-[420px] w-full rounded-xl' />
      <Skeleton className='h-[360px] w-full rounded-xl' />
      <Skeleton className='h-[180px] w-full rounded-xl' />
    </div>
  )
}

function RankingsGuide(props: { pricingAccess: ModuleAccess }) {
  const { t } = useTranslation()
  const pricingLinkPolicy = getModuleLinkPolicy(props.pricingAccess)
  const checks = [
    t('Persona and dialogue consistency across multi-turn sessions'),
    t('Context-window behavior for long conversations'),
    t('Input, output, cache, and other token pricing'),
    t('Provider availability, latency, safety rules, and target languages'),
  ]

  return (
    <section className='border-border/50 grid gap-10 border-t py-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20'>
      <div>
        <h2 className='font-display max-w-xl text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight'>
          {t('How to use AI model rankings')}
        </h2>
        <p className='text-muted-foreground mt-4 max-w-2xl text-sm leading-7'>
          {t(
            'Rankings show which models and providers are attracting usage on Nexlane. Treat popularity and momentum as discovery signals, then validate each candidate with your own production prompts.'
          )}
        </p>
        <p className='text-muted-foreground mt-3 max-w-2xl text-sm leading-7'>
          {t(
            'A higher rank does not prove that a model is the best fit for every conversation product. Compare model pricing, context support, provider availability, and your own evaluation results before moving production traffic.'
          )}
        </p>
        <div className='mt-6 flex flex-wrap gap-2'>
          {pricingLinkPolicy.available ? (
            <Link
              to='/pricing'
              rel={pricingLinkPolicy.indexable ? undefined : 'nofollow'}
              className={cn(
                buttonVariants(),
                'bg-primary text-primary-foreground hover:bg-primary/90 h-11 rounded-full px-6 text-sm hover:opacity-100'
              )}
            >
              {t('Compare model pricing')}
            </Link>
          ) : null}
          <Link
            to='/docs'
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-11 rounded-full px-6 text-sm'
            )}
          >
            {t('API Documentation')}
          </Link>
        </div>
      </div>

      <div>
        <h3 className='text-base font-semibold'>
          {t('What to verify before moving traffic')}
        </h3>
        <ul className='mt-4 space-y-3'>
          {checks.map((check) => (
            <li
              key={check}
              className='text-muted-foreground flex gap-3 text-sm leading-6'
            >
              <span
                aria-hidden='true'
                className='bg-primary mt-2 size-1.5 shrink-0 rounded-full'
              />
              <span>{check}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
