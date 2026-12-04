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
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  CircleDollarSign,
  MessagesSquare,
  Route,
} from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'

import { LaneField } from '@/components/brand'
import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { StructuredData } from '@/components/structured-data'
import { buttonVariants } from '@/components/ui/button'
import { usePublicModuleLinkPolicy } from '@/hooks/use-public-module-link-policy'
import { normalizeInterfaceLanguage, toIntlLocale } from '@/i18n/languages'
import {
  ABOUT_STRUCTURED_CONTENT,
  createAboutStructuredData,
} from '@/lib/about-structured-data'
import { isHttpUrl, isLikelyHtml } from '@/lib/content-format'
import { PUBLIC_QUERY_RETRY_OPTIONS } from '@/lib/public-query'
import { SITE_LANGUAGE } from '@/lib/site-identity'
import { cn } from '@/lib/utils'

import { hasContentHeading, isLegacyNexlaneAboutContent } from './about-content'
import { AboutLoadingState } from './about-loading-state'
import { getAboutContent } from './api'

const RichContent = lazy(() =>
  import('@/components/rich-content').then((module) => ({
    default: module.RichContent,
  }))
)

const ABOUT_HEADING = 'About Nexlane'
const ABOUT_INTRO =
  'Nexlane is an AI model API and comparison platform for developers and product teams. It combines model discovery, transparent token pricing, API access, usage records, and account controls in one workflow.'

function EmptyAboutState() {
  const { t } = useTranslation()
  const pricingLinkPolicy = usePublicModuleLinkPolicy('pricing')
  const capabilities = [
    {
      title: t('Broad model access'),
      description: t(
        'Compare models from multiple providers without maintaining a separate account, key, and billing workflow for each one.'
      ),
      icon: MessagesSquare,
    },
    {
      title: t('Fit by workload'),
      description: t(
        'Filter by provider, endpoint, tags, context, and billing mode, then validate the shortlist with representative requests.'
      ),
      icon: CircleDollarSign,
    },
    {
      title: t('Cost controls'),
      description: t(
        'Match model cost to the value and complexity of each task.'
      ),
      icon: Route,
    },
  ]
  const evaluationSteps = [
    {
      title: t('Define the conversation you need to preserve'),
      description: t(
        'Write down target languages, expected history length, output range, safety constraints, and budget. These requirements make model comparisons specific to your product.'
      ),
    },
    {
      title: t('Compare available models with the same prompt set'),
      description: t(
        'Review current token pricing, context details, provider availability, endpoints, and capabilities. Then call shortlisted model IDs with identical multi-turn conversations so the results are comparable.'
      ),
    },
    {
      title: t('Review usage before increasing traffic'),
      description: t(
        'Check the recorded model, input and output tokens, cost, timing, and request ID. Use those records with a qualitative review of consistency and continuity before moving more traffic.'
      ),
    },
  ]

  return (
    <>
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <section className='relative overflow-hidden px-6 pt-28 pb-16 md:pt-36 md:pb-20'>
          <LaneField glow className='opacity-80' />
          <header className='relative mx-auto max-w-6xl'>
            <p className='text-primary text-xs font-semibold tracking-[0.14em] uppercase'>
              {t('About')}
            </p>
            <h1 className='font-display mt-5 max-w-3xl text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.02] font-bold tracking-tight text-balance'>
              {t(ABOUT_HEADING)}
            </h1>
            <p className='text-muted-foreground mt-6 max-w-2xl text-lg leading-relaxed text-pretty'>
              {t(ABOUT_INTRO)}
            </p>
          </header>
        </section>

        <div className='mx-auto max-w-6xl px-6 pb-16 sm:pb-24'>
          <section className='border-border/50 border-t py-12'>
            <h2 className='font-display max-w-2xl text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight'>
              {t('The problems Nexlane is built to solve')}
            </h2>
            <div className='mt-10 grid gap-5 md:grid-cols-3'>
              {capabilities.map((capability) => {
                const Icon = capability.icon
                return (
                  <div
                    key={capability.title}
                    className='bg-card rounded-2xl border p-7 shadow-xs'
                  >
                    <div className='border-border/70 from-muted/80 to-muted/25 text-foreground/75 flex size-11 items-center justify-center rounded-xl border bg-linear-to-b shadow-[inset_0_1px_0_color-mix(in_oklch,var(--foreground)_7%,transparent)]'>
                      <Icon className='size-5' strokeWidth={1.6} />
                    </div>
                    <h3 className='mt-5 text-base font-semibold'>
                      {capability.title}
                    </h3>
                    <p className='text-muted-foreground mt-2 text-sm leading-6'>
                      {capability.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>

          <section className='mt-20 grid gap-12 lg:grid-cols-[0.76fr_1.24fr] lg:gap-24'>
            <div>
              <h2 className='font-display max-w-lg text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'>
                {t(
                  'A practical path from model shortlist to production traffic'
                )}
              </h2>
              <p className='text-muted-foreground mt-5 max-w-xl text-sm leading-7'>
                {t(
                  'Use the same developer workflow for general chat, content, support, long-form conversation, and specialized character experiences.'
                )}
              </p>
              <Link
                to='/docs'
                className='group text-primary hover:text-primary/80 mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold transition-colors'
              >
                {t('Read the API quickstart')}
                <ArrowRight
                  aria-hidden='true'
                  className='size-4 transition-transform group-hover:translate-x-0.5'
                />
              </Link>
            </div>
            <ol className='border-border/50 divide-border/50 divide-y border-y'>
              {evaluationSteps.map((step, index) => (
                <li
                  key={step.title}
                  className='grid gap-3 py-6 sm:grid-cols-[3rem_1fr] sm:gap-5'
                >
                  <span className='text-primary font-mono text-sm tabular-nums'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className='text-base font-semibold text-balance'>
                      {step.title}
                    </h3>
                    <p className='text-muted-foreground mt-2 text-sm leading-7'>
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className='relative mt-16 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl bg-[oklch(0.16_0.02_275)] p-7 text-[oklch(0.95_0.01_270)] sm:flex-row sm:items-center sm:p-9'>
            <LaneField className='opacity-60' />
            <div className='relative'>
              <h2 className='font-display text-2xl font-bold tracking-tight'>
                {t('Start with the model catalog')}
              </h2>
              <p className='mt-2 max-w-xl text-sm leading-6 text-white/70'>
                {t(
                  'Compare available AI model pricing and capabilities, then test the shortlist with a Nexlane API key.'
                )}
              </p>
            </div>
            {pricingLinkPolicy.available ? (
              <Link
                to='/pricing'
                rel={pricingLinkPolicy.indexable ? undefined : 'nofollow'}
                className={cn(
                  buttonVariants(),
                  'bg-primary text-primary-foreground hover:bg-primary/90 group relative h-11 shrink-0 gap-1.5 rounded-full px-6 text-sm hover:opacity-100'
                )}
              >
                {t('Compare model pricing')}
                <ArrowRight
                  aria-hidden='true'
                  className='size-4 transition-transform group-hover:translate-x-0.5'
                />
              </Link>
            ) : (
              <Link
                to='/docs'
                className={cn(
                  buttonVariants(),
                  'bg-primary text-primary-foreground hover:bg-primary/90 group relative h-11 shrink-0 gap-1.5 rounded-full px-6 text-sm hover:opacity-100'
                )}
              >
                {t('API Documentation')}
                <ArrowRight
                  aria-hidden='true'
                  className='size-4 transition-transform group-hover:translate-x-0.5'
                />
              </Link>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}

export function About() {
  const { i18n, t } = useTranslation()
  const { data, isLoading } = useQuery({
    queryKey: ['about-content'],
    queryFn: getAboutContent,
    ...PUBLIC_QUERY_RETRY_OPTIONS,
  })

  const rawContent = data?.data?.trim() ?? ''
  const hasContent =
    rawContent.length > 0 && !isLegacyNexlaneAboutContent(rawContent)
  const isUrl = hasContent && isHttpUrl(rawContent)
  const contentIsHtml = hasContent && isLikelyHtml(rawContent)
  const customContentHasHeading = hasContentHeading(
    rawContent,
    contentIsHtml ? 'html' : 'markdown'
  )
  const structuredLanguage =
    toIntlLocale(
      normalizeInterfaceLanguage(i18n.resolvedLanguage || i18n.language)
    ) || SITE_LANGUAGE
  const structuredData = createAboutStructuredData(
    {
      name: t(ABOUT_STRUCTURED_CONTENT.page.name),
      description: t(ABOUT_STRUCTURED_CONTENT.page.description),
      breadcrumbName: t(ABOUT_STRUCTURED_CONTENT.page.breadcrumbName),
    },
    structuredLanguage
  )
  const preserveServerStructuredData = structuredLanguage === SITE_LANGUAGE

  if (isLoading) {
    return (
      <>
        <StructuredData
          id='nexlane-page-structured-data'
          data={structuredData}
          preserveExisting={preserveServerStructuredData}
        />
        <PublicLayout>
          <AboutLoadingState
            heading={t(ABOUT_HEADING)}
            intro={t(ABOUT_INTRO)}
            loadingLabel={t('Loading...')}
          />
        </PublicLayout>
      </>
    )
  }

  if (!hasContent) {
    return (
      <>
        <StructuredData
          id='nexlane-page-structured-data'
          data={structuredData}
          preserveExisting={preserveServerStructuredData}
        />
        <PublicLayout showMainContainer={false}>
          <EmptyAboutState />
        </PublicLayout>
      </>
    )
  }

  if (isUrl) {
    return (
      <PublicLayout showMainContainer={false}>
        <main id='main-content' tabIndex={-1} className='outline-none'>
          <iframe
            src={rawContent}
            className='h-[calc(100vh-3.5rem)] w-full border-0'
            title={t('About')}
            sandbox='allow-forms allow-popups allow-popups-to-escape-sandbox allow-scripts'
          />
        </main>
      </PublicLayout>
    )
  }

  if (contentIsHtml) {
    return (
      <PublicLayout showMainContainer={false}>
        <main
          id='main-content'
          tabIndex={-1}
          className='mx-auto w-full max-w-4xl px-4 pt-28 pb-16 outline-none sm:pt-32 sm:pb-24'
        >
          {!customContentHasHeading ? (
            <h1 className='sr-only'>{t(ABOUT_HEADING)}</h1>
          ) : null}
          <Suspense
            fallback={
              <AboutLoadingState
                heading={t(ABOUT_HEADING)}
                intro={t(ABOUT_INTRO)}
                loadingLabel={t('Loading...')}
              />
            }
          >
            <RichContent
              mode='html'
              htmlVariant='isolated'
              content={rawContent}
              isolatedClassName='prose prose-neutral dark:prose-invert max-w-none'
            />
          </Suspense>
        </main>
        <Footer />
      </PublicLayout>
    )
  }

  return (
    <PublicLayout showMainContainer={false}>
      <main
        id='main-content'
        tabIndex={-1}
        className='mx-auto w-full max-w-4xl px-4 pt-28 pb-16 outline-none sm:pt-32 sm:pb-24'
      >
        {!customContentHasHeading ? (
          <h1 className='sr-only'>{t(ABOUT_HEADING)}</h1>
        ) : null}
        <Suspense
          fallback={
            <AboutLoadingState
              heading={t(ABOUT_HEADING)}
              intro={t(ABOUT_INTRO)}
              loadingLabel={t('Loading...')}
            />
          }
        >
          <RichContent
            mode='markdown'
            content={rawContent}
            className='prose-neutral dark:prose-invert max-w-none'
          />
        </Suspense>
      </main>
      <Footer />
    </PublicLayout>
  )
}
