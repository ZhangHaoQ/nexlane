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

import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { PublicProductGuideLinks } from '@/components/public-product-guide-links'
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

import { AboutLoadingState } from './about-loading-state'
import { getAboutContent } from './api'

const RichContent = lazy(() =>
  import('@/components/rich-content').then((module) => ({
    default: module.RichContent,
  }))
)

const ABOUT_HEADING = 'About LakeLM'
const ABOUT_INTRO =
  'LakeLM helps developers choose and access AI models for roleplay, character chat, companion apps, and long-form conversations. The goal is simple: make conversation quality, model cost, and API operations easier to evaluate in one place.'

function EmptyAboutState() {
  const { t } = useTranslation()
  const pricingLinkPolicy = usePublicModuleLinkPolicy('pricing')
  const capabilities = [
    {
      title: t('Choose models for conversation quality'),
      description: t(
        'Compare models for persona consistency, dialogue style, long-form context, provider, and token price.'
      ),
      icon: MessagesSquare,
    },
    {
      title: t('Control inference cost'),
      description: t(
        'Review available input, output, cache, and other billing components before moving traffic.'
      ),
      icon: CircleDollarSign,
    },
    {
      title: t('Keep integration changes small'),
      description: t(
        'Use familiar API routes and model identifiers to test alternatives without rebuilding the product around each provider.'
      ),
      icon: Route,
    },
  ]
  const evaluationSteps = [
    {
      title: t('Define the conversation you need to preserve'),
      description: t(
        'Write down persona rules, target languages, expected history length, output range, safety constraints, and budget. These requirements make model comparisons specific to your product.'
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
      <main
        id='main-content'
        tabIndex={-1}
        className='mx-auto max-w-6xl px-4 py-16 outline-none sm:py-24'
      >
        <header className='max-w-3xl'>
          <h1 className='text-3xl leading-tight font-bold tracking-tight sm:text-5xl'>
            {t(ABOUT_HEADING)}
          </h1>
          <p className='text-muted-foreground mt-6 max-w-2xl text-base leading-8 sm:text-lg'>
            {t(ABOUT_INTRO)}
          </p>
        </header>

        <section className='border-border/50 mt-16 border-y py-12'>
          <h2 className='max-w-2xl text-2xl font-bold tracking-tight'>
            {t('The problems LakeLM is built to solve')}
          </h2>
          <div className='mt-10 grid gap-10 md:grid-cols-3'>
            {capabilities.map((capability) => {
              const Icon = capability.icon
              return (
                <div key={capability.title}>
                  <div className='bg-muted flex size-11 items-center justify-center rounded-xl'>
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
            <h2 className='max-w-lg text-2xl font-bold tracking-tight text-balance sm:text-3xl'>
              {t('A practical path from model shortlist to production traffic')}
            </h2>
            <p className='text-muted-foreground mt-5 max-w-xl text-sm leading-7'>
              {t(
                'LakeLM is for developers and small teams building roleplay, character chat, AI companion, and other long-form conversational products. The workflow connects model discovery with the operating evidence needed to make a decision.'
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

        <section className='mt-16 grid gap-10 lg:grid-cols-2 lg:gap-20'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('Why conversation models need a focused evaluation')}
            </h2>
            <p className='text-muted-foreground mt-5 text-sm leading-7'>
              {t(
                'A model can perform well on general benchmarks and still lose a character voice, repeat phrases, ignore relationship context, or become less coherent over a long session. LakeLM organizes discovery around the questions conversation teams actually need to test, while keeping model pricing and API access close to the evaluation workflow.'
              )}
            </p>
          </div>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('Built for informed model choices')}
            </h2>
            <p className='text-muted-foreground mt-5 text-sm leading-7'>
              {t(
                'LakeLM does not assume one model is best for every product. Developers should compare candidates with their own prompts, safety rules, target languages, expected conversation lengths, and budget before increasing traffic.'
              )}
            </p>
          </div>
        </section>

        <section
          aria-labelledby='product-guides-title'
          className='mt-20 grid gap-10 lg:grid-cols-[0.76fr_1.24fr] lg:gap-24'
        >
          <div>
            <h2
              id='product-guides-title'
              className='max-w-lg text-2xl font-bold tracking-tight text-balance sm:text-3xl'
            >
              {t('Choose a model for your product')}
            </h2>
            <p className='text-muted-foreground mt-5 max-w-xl text-sm leading-7'>
              {t(
                'Use the guide closest to your product to turn broad model discovery into a focused evaluation plan.'
              )}
            </p>
          </div>

          <PublicProductGuideLinks labelledBy='product-guides-title' />
        </section>

        <section className='bg-muted/35 border-border/50 mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl border p-7 sm:flex-row sm:items-center sm:p-9'>
          <div>
            <h2 className='text-xl font-semibold'>
              {t('Start with the model catalog')}
            </h2>
            <p className='text-muted-foreground mt-2 max-w-xl text-sm leading-6'>
              {t(
                'Compare available AI model pricing and capabilities, then test the shortlist with a LakeLM API key.'
              )}
            </p>
          </div>
          {pricingLinkPolicy.available ? (
            <Link
              to='/pricing'
              rel={pricingLinkPolicy.indexable ? undefined : 'nofollow'}
              className={cn(
                buttonVariants(),
                'group h-11 shrink-0 gap-1.5 px-4 text-sm'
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
                'group h-11 shrink-0 gap-1.5 px-4 text-sm'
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
      </main>
      <Footer />
    </>
  )
}

export function About() {
  const { t, i18n } = useTranslation()
  const { data, isLoading } = useQuery({
    queryKey: ['about-content'],
    queryFn: getAboutContent,
    ...PUBLIC_QUERY_RETRY_OPTIONS,
  })

  const rawContent = data?.data?.trim() ?? ''
  const hasContent = rawContent.length > 0
  const isUrl = hasContent && isHttpUrl(rawContent)
  const contentIsHtml = hasContent && isLikelyHtml(rawContent)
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
          id='lakelm-page-structured-data'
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
          id='lakelm-page-structured-data'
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
        <main id='main-content' tabIndex={-1} className='outline-none'>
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
              className='prose-neutral dark:prose-invert max-w-none'
            />
          </Suspense>
        </main>
      </PublicLayout>
    )
  }

  return (
    <PublicLayout>
      <Suspense
        fallback={
          <AboutLoadingState
            heading={t(ABOUT_HEADING)}
            intro={t(ABOUT_INTRO)}
            loadingLabel={t('Loading...')}
          />
        }
      >
        <div className='mx-auto max-w-6xl px-4 py-8'>
          <RichContent
            mode='markdown'
            content={rawContent}
            className='prose-neutral dark:prose-invert max-w-none'
          />
        </div>
      </Suspense>
    </PublicLayout>
  )
}
