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
import {
  ArrowRight,
  CheckCircle2,
  ListChecks,
  LockKeyhole,
  MessageSquareCode,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { LaneField } from '@/components/brand'
import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { StructuredData } from '@/components/structured-data'
import { buttonVariants } from '@/components/ui/button'
import { usePublicModuleLinkPolicy } from '@/hooks/use-public-module-link-policy'
import {
  DOCS_FAQ_ITEMS,
  DOCS_QUICKSTART_STEPS,
  DOCS_STRUCTURED_CONTENT,
  DOCS_STRUCTURED_DATA,
} from '@/lib/docs-structured-data'
import { getPublicAppLinkRel } from '@/lib/seo'
import { cn } from '@/lib/utils'

import { CopyableCode } from './components/copyable-code'
import {
  CLIENT_PRACTICES,
  CONSOLE_WORKFLOW,
  CURL_REQUEST,
  ENDPOINT_FACTS,
  PRODUCTION_CHECKLIST,
  PYTHON_REQUEST,
} from './docs-content'

const PRIMARY_CTA_CLASS = cn(
  buttonVariants(),
  'bg-primary text-primary-foreground hover:bg-primary/90 hover:opacity-100 group h-11 gap-2 rounded-full px-6 text-sm'
)
const OUTLINE_CTA_CLASS = cn(
  buttonVariants({ variant: 'outline' }),
  'h-11 rounded-full px-6 text-sm'
)

const QUICKSTART_SECTIONS = [
  { href: '#first-request', label: 'First request' },
  { href: '#developer-workflow', label: 'Account workflow' },
  { href: '#python-client', label: 'Python client' },
  { href: '#production-checklist', label: 'Production checklist' },
  { href: '#quickstart-faq', label: 'Quickstart FAQ' },
] as const

export function ApiQuickstart() {
  const { t } = useTranslation()
  const pricingLinkPolicy = usePublicModuleLinkPolicy('pricing')

  return (
    <PublicLayout showMainContainer={false}>
      <StructuredData
        id='nexlane-page-structured-data'
        data={DOCS_STRUCTURED_DATA}
        preserveExisting
      />
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <section className='relative overflow-hidden px-6 pt-28 pb-20 md:pt-36 md:pb-28'>
          <LaneField glow className='opacity-80' />
          <div className='relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20'>
            <div>
              <Link
                to='/'
                className='text-primary -ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-xs font-semibold tracking-[0.14em] uppercase transition-colors hover:opacity-80'
              >
                <ArrowRight className='size-4 rotate-180' />
                {t('Nexlane developer guide')}
              </Link>
              <h1 className='font-display mt-7 max-w-3xl text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.02] font-bold tracking-tight text-balance'>
                {t(DOCS_STRUCTURED_CONTENT.howToName)}
              </h1>
              <p className='text-muted-foreground mt-6 max-w-2xl text-lg leading-relaxed text-pretty'>
                {t(
                  'Create an API key, choose an available model, and call Chat Completions with the same prompts you plan to run in your product.'
                )}
              </p>
              <div className='mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap'>
                <Link
                  to='/sign-up'
                  rel={getPublicAppLinkRel('/sign-up')}
                  className={cn(PRIMARY_CTA_CLASS, 'w-full sm:w-auto')}
                >
                  {t('Create API account')}
                  <ArrowRight
                    aria-hidden='true'
                    className='size-4 transition-transform group-hover:translate-x-0.5'
                  />
                </Link>
                {pricingLinkPolicy.available ? (
                  <Link
                    to='/pricing'
                    rel={getPublicAppLinkRel(
                      '/pricing',
                      !pricingLinkPolicy.indexable
                    )}
                    className={cn(OUTLINE_CTA_CLASS, 'w-full sm:w-auto')}
                  >
                    {t('Browse model IDs')}
                  </Link>
                ) : null}
              </div>
              <Link
                to='/openai-compatible-api'
                className='text-muted-foreground hover:text-foreground group mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium transition-colors'
              >
                {t('Migrating an existing OpenAI client?')}
                <ArrowRight
                  aria-hidden='true'
                  className='size-4 transition-transform group-hover:translate-x-0.5'
                />
              </Link>
            </div>
            <CopyableCode
              label={t('Chat Completions cURL request')}
              language='cURL'
              code={CURL_REQUEST}
            />
          </div>
        </section>

        <section className='border-border/40 border-y px-6'>
          <div className='divide-border/50 mx-auto grid max-w-6xl md:grid-cols-3 md:divide-x'>
            {ENDPOINT_FACTS.map((item) => (
              <div key={item.label} className='py-6 md:px-7 md:first:pl-0'>
                <p className='text-muted-foreground text-sm font-medium'>
                  {t(item.label)}
                </p>
                <code className='mt-2 block font-mono text-sm font-semibold break-all'>
                  {item.value}
                </code>
              </div>
            ))}
          </div>
        </section>

        <nav
          aria-label='Quickstart sections'
          className='border-border/40 overflow-x-auto border-b px-4 sm:px-6'
        >
          <div className='mx-auto flex w-max max-w-6xl min-w-full items-center gap-1 py-2'>
            <span className='text-muted-foreground shrink-0 px-2 text-sm font-medium'>
              {t('On this page')}
            </span>
            {QUICKSTART_SECTIONS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className='text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/40 inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none'
              >
                {t(item.label)}
              </a>
            ))}
          </div>
        </nav>

        <section className='px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.68fr_1.32fr] lg:gap-24'>
            <div>
              <ListChecks
                aria-hidden='true'
                className='text-primary size-8'
                strokeWidth={1.5}
              />
              <h2
                id='first-request'
                tabIndex={-1}
                className='font-display mt-6 scroll-mt-24 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance outline-none'
              >
                {t('First request in four steps')}
              </h2>
              <p className='text-muted-foreground mt-5 max-w-lg text-sm leading-7 text-pretty md:text-base'>
                {t(
                  'Keep the first test small and observable. Confirm the request, response, token usage, and selected model before adding your full conversation history.'
                )}
              </p>
            </div>
            <ol className='border-border/50 divide-border/50 divide-y border-y'>
              {DOCS_QUICKSTART_STEPS.map((item, index) => (
                <li
                  key={item.title}
                  className='grid gap-4 py-6 sm:grid-cols-[3rem_1fr_auto] sm:items-start sm:gap-6'
                >
                  <span className='text-primary font-mono text-sm tabular-nums'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className='text-base font-semibold'>{t(item.title)}</h3>
                    <p className='text-muted-foreground mt-2 max-w-2xl text-sm leading-6'>
                      {t(item.description)}
                    </p>
                  </div>
                  {item.link &&
                  (item.link.href !== '/pricing' ||
                    pricingLinkPolicy.available) ? (
                    <Link
                      to={item.link.href}
                      rel={getPublicAppLinkRel(
                        item.link.href,
                        item.link.href === '/pricing' &&
                          !pricingLinkPolicy.indexable
                      )}
                      className='group text-primary hover:text-primary/80 inline-flex min-h-11 items-center gap-2 self-center text-sm font-semibold transition-colors sm:justify-self-end'
                    >
                      {t(item.link.label)}
                      <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
                    </Link>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className='border-border/40 bg-muted/10 border-y px-6 py-24 md:py-32'>
          <div className='mx-auto max-w-6xl'>
            <div className='max-w-3xl'>
              <p className='text-primary text-xs font-semibold tracking-[0.14em] uppercase'>
                {t('One developer workflow')}
              </p>
              <h2
                id='developer-workflow'
                tabIndex={-1}
                className='font-display mt-5 scroll-mt-24 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance outline-none'
              >
                {t('Move from model selection to day-to-day API operation')}
              </h2>
              <p className='text-muted-foreground mt-5 max-w-2xl text-sm leading-7 text-pretty md:text-base'>
                {t(
                  'A first response only proves the connection. Nexlane keeps the model catalog, API key management, and usage records close to the same developer account so you can evaluate, operate, and troubleshoot the integration with less guesswork.'
                )}
              </p>
            </div>

            <div className='mt-14 grid gap-5 lg:grid-cols-3'>
              {CONSOLE_WORKFLOW.map((item) => (
                <article
                  key={item.title}
                  className='bg-card flex flex-col rounded-2xl border p-7 shadow-xs'
                >
                  <item.icon
                    aria-hidden='true'
                    className='text-primary size-6'
                    strokeWidth={1.5}
                  />
                  <h3 className='mt-6 text-lg leading-7 font-semibold text-balance'>
                    {t(item.title)}
                  </h3>
                  <p className='text-muted-foreground mt-3 flex-1 text-sm leading-7'>
                    {t(item.description)}
                  </p>
                  {item.link.href !== '/pricing' ||
                  pricingLinkPolicy.available ? (
                    <Link
                      to={item.link.href}
                      rel={getPublicAppLinkRel(
                        item.link.href,
                        item.link.href === '/pricing' &&
                          !pricingLinkPolicy.indexable
                      )}
                      className='group text-primary hover:text-primary/80 mt-6 inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold transition-colors'
                    >
                      {t(item.link.label)}
                      <ArrowRight
                        aria-hidden='true'
                        className='size-4 transition-transform group-hover:translate-x-0.5'
                      />
                    </Link>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className='border-border/40 bg-muted/10 border-y px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl items-start gap-14 lg:grid-cols-[0.88fr_1.12fr] lg:gap-24'>
            <div>
              <MessageSquareCode
                aria-hidden='true'
                className='text-primary size-8'
                strokeWidth={1.5}
              />
              <h2
                id='python-client'
                tabIndex={-1}
                className='font-display mt-6 scroll-mt-24 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance outline-none'
              >
                {t('Use the same endpoint from an OpenAI client')}
              </h2>
              <p className='text-muted-foreground mt-5 max-w-xl text-sm leading-7 text-pretty md:text-base'>
                {t(
                  'Set the client base URL to Nexlane, keep the API key in an environment variable, and use an exact model ID from the current catalog. Models can differ in supported parameters and context behavior, so validate the request you will run in production.'
                )}
              </p>
              <div className='border-border/50 mt-8 divide-y border-y'>
                {CLIENT_PRACTICES.map((item) => (
                  <p key={item} className='flex gap-3 py-4 text-sm leading-6'>
                    <CheckCircle2 className='text-primary mt-1 size-4 shrink-0' />
                    <span>{t(item)}</span>
                  </p>
                ))}
              </div>
            </div>
            <CopyableCode
              label={t('Python Chat Completions request')}
              language='Python'
              code={PYTHON_REQUEST}
            />
          </div>
        </section>

        <section className='px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.72fr_1.28fr] lg:gap-24'>
            <div>
              <LockKeyhole
                aria-hidden='true'
                className='text-primary size-8'
                strokeWidth={1.5}
              />
              <h2
                id='production-checklist'
                tabIndex={-1}
                className='font-display mt-6 scroll-mt-24 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance outline-none'
              >
                {t('Before production traffic')}
              </h2>
              <p className='text-muted-foreground mt-4 max-w-lg text-sm leading-7'>
                {t(
                  'A successful response proves the connection. Production readiness also depends on key handling, product-specific evaluation, model availability, cost controls, and your data policy.'
                )}
              </p>
            </div>
            <div className='border-border/50 divide-border/50 divide-y border-y'>
              {PRODUCTION_CHECKLIST.map((item) => (
                <div
                  key={item.title}
                  className='grid gap-4 py-6 sm:grid-cols-[2rem_1fr] sm:gap-5'
                >
                  <item.icon
                    aria-hidden='true'
                    className='text-primary mt-0.5 size-5'
                    strokeWidth={1.6}
                  />
                  <div>
                    <h3 className='font-semibold'>{t(item.title)}</h3>
                    <p className='text-muted-foreground mt-2 text-sm leading-6'>
                      {t(item.description)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className='border-border/40 bg-muted/15 border-y px-6 py-24 md:py-32'>
          <div className='mx-auto max-w-4xl'>
            <h2
              id='quickstart-faq'
              tabIndex={-1}
              className='font-display scroll-mt-24 text-center text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance outline-none'
            >
              {t('Nexlane API quickstart questions')}
            </h2>
            <div className='border-border/50 mt-12 divide-y border-y'>
              {DOCS_FAQ_ITEMS.map((item) => (
                <details key={item.question} className='group'>
                  <summary className='focus-visible:ring-ring/40 flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden'>
                    {t(item.question)}
                    <CheckCircle2 className='text-muted-foreground group-open:text-primary size-4 shrink-0 transition-colors' />
                  </summary>
                  <p className='text-muted-foreground max-w-3xl pb-6 text-sm leading-7'>
                    {t(item.answer)}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className='px-6 py-20 md:py-28'>
          <div className='mx-auto flex max-w-4xl flex-col items-center text-center'>
            <h2 className='font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'>
              {t('Choose a model, then test your own conversation')}
            </h2>
            <p className='text-muted-foreground mt-4 max-w-xl text-sm leading-7'>
              {t(
                'Start with current pricing and model details. Keep the prompt and review criteria fixed while you compare candidates.'
              )}
            </p>
            <div className='mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap'>
              {pricingLinkPolicy.available ? (
                <Link
                  to='/pricing'
                  rel={getPublicAppLinkRel(
                    '/pricing',
                    !pricingLinkPolicy.indexable
                  )}
                  className={PRIMARY_CTA_CLASS}
                >
                  {t('Browse models and pricing')}
                  <ArrowRight
                    aria-hidden='true'
                    className='size-4 transition-transform group-hover:translate-x-0.5'
                  />
                </Link>
              ) : null}
              <Link to='/openai-compatible-api' className={OUTLINE_CTA_CLASS}>
                {t('Migrate from the OpenAI SDK')}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </PublicLayout>
  )
}
