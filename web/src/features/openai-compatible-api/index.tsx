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
  KeyRound,
  Replace,
  ShieldCheck,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { LaneField } from '@/components/brand'
import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { StructuredData } from '@/components/structured-data'
import { buttonVariants } from '@/components/ui/button'
import { usePublicModuleLinkPolicy } from '@/hooks/use-public-module-link-policy'
import { getPublicAppLinkRel } from '@/lib/seo'
import { SITE_ORIGIN } from '@/lib/site-identity'
import {
  createSolutionStructuredData,
  SOLUTION_STRUCTURED_CONTENT,
} from '@/lib/solution-structured-data'
import { cn } from '@/lib/utils'

import { CopyableCode } from '../docs/components/copyable-code'
import {
  COMPATIBILITY_ROWS,
  ENDPOINT_FACTS,
  MIGRATION_STEPS,
  MODEL_LEVEL_CHECKS,
  PYTHON_EXAMPLE,
} from './openai-compatible-content'

const PRIMARY_CTA_CLASS = cn(
  buttonVariants(),
  'bg-primary text-primary-foreground hover:bg-primary/90 hover:opacity-100 group h-11 gap-2 rounded-full px-6 text-sm'
)
const OUTLINE_CTA_CLASS = cn(
  buttonVariants({ variant: 'outline' }),
  'h-11 rounded-full px-6 text-sm'
)

const CONTENT = SOLUTION_STRUCTURED_CONTENT['openai-compatible-api']
const BASE_URL = `${SITE_ORIGIN}/v1`

export function OpenAICompatibleApi() {
  const { t } = useTranslation()
  const pricingLinkPolicy = usePublicModuleLinkPolicy('pricing')

  return (
    <PublicLayout showMainContainer={false}>
      <StructuredData
        id='nexlane-page-structured-data'
        data={createSolutionStructuredData('openai-compatible-api')}
        preserveExisting
      />
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <section className='relative overflow-hidden px-6 pt-28 pb-24 md:pt-36 md:pb-32'>
          <LaneField glow className='opacity-80' />
          <div className='relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20'>
            <div>
              <Link
                to='/docs'
                className='text-primary -ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-xs font-semibold tracking-[0.14em] uppercase transition-colors hover:opacity-80'
              >
                <ArrowRight aria-hidden='true' className='size-4 rotate-180' />
                {t('Nexlane developer guide')}
              </Link>
              <h1 className='font-display mt-7 max-w-3xl text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.02] font-bold tracking-tight text-balance'>
                {t('OpenAI-compatible API for Chat Completions')}
              </h1>
              <p className='text-muted-foreground mt-6 max-w-2xl text-lg leading-relaxed text-pretty'>
                {t(CONTENT.summary)}
              </p>
              <div className='mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap'>
                <Link
                  to='/docs'
                  className={cn(PRIMARY_CTA_CLASS, 'w-full sm:w-auto')}
                >
                  {t('Open API quickstart')}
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
                    {t('Choose a model ID')}
                  </Link>
                ) : null}
              </div>
            </div>
            <CopyableCode
              label={t('OpenAI client')}
              language='Python'
              code={PYTHON_EXAMPLE}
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

        <section className='px-6 py-24 md:py-32'>
          <div className='mx-auto max-w-6xl'>
            <div className='grid gap-10 lg:grid-cols-[0.68fr_1.32fr] lg:gap-20'>
              <div>
                <Replace
                  aria-hidden='true'
                  className='text-primary size-8'
                  strokeWidth={1.5}
                />
                <h2 className='font-display mt-6 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'>
                  {t('Keep the familiar request shape, review what changes')}
                </h2>
                <p className='text-muted-foreground mt-5 max-w-lg text-sm leading-7 text-pretty md:text-base'>
                  {t(
                    'Compatibility reduces migration work. It does not make every provider, endpoint, parameter, or model behavior identical.'
                  )}
                </p>
              </div>
              <div className='bg-card overflow-hidden rounded-2xl border shadow-xs'>
                <div className='bg-muted/40 text-muted-foreground hidden grid-cols-[0.58fr_1fr_1fr] gap-5 border-b px-5 py-3 text-sm font-medium sm:grid'>
                  <span>{t('Integration detail')}</span>
                  <span>{t('Familiar pattern')}</span>
                  <span>{t('Nexlane review')}</span>
                </div>
                <div className='divide-border/50 divide-y'>
                  {COMPATIBILITY_ROWS.map((row) => (
                    <div
                      key={row.item}
                      className='grid gap-3 px-5 py-5 sm:grid-cols-[0.58fr_1fr_1fr] sm:gap-5'
                    >
                      <h3 className='text-sm font-semibold'>{t(row.item)}</h3>
                      <p className='text-muted-foreground text-sm leading-6'>
                        {row.verbatim?.familiar
                          ? row.familiar
                          : t(row.familiar)}
                      </p>
                      <p className='text-sm leading-6'>
                        {row.verbatim?.review ? row.review : t(row.review)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className='border-border/40 bg-muted/15 border-y px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.72fr_1.28fr] lg:gap-24'>
            <div>
              <ShieldCheck
                aria-hidden='true'
                className='text-primary size-8'
                strokeWidth={1.5}
              />
              <h2 className='font-display mt-6 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'>
                {t('A production migration is four checks, not one URL change')}
              </h2>
              <p className='text-muted-foreground mt-4 text-sm leading-7'>
                {t(
                  'Start with a development key and representative prompts. Move traffic only after the response and billing behavior match your expectations.'
                )}
              </p>
            </div>
            <ol className='border-border/50 divide-border/50 divide-y border-y'>
              {MIGRATION_STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className='grid gap-3 py-5 sm:grid-cols-[42px_180px_1fr] sm:gap-5'
                >
                  <span className='text-primary font-mono text-sm tabular-nums'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className='text-sm font-semibold'>{t(step.title)}</h3>
                  <p className='text-muted-foreground text-sm leading-6'>
                    {t(step.description, { baseUrl: BASE_URL })}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className='px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.76fr_1.24fr] lg:gap-24'>
            <div>
              <KeyRound
                aria-hidden='true'
                className='text-primary size-8'
                strokeWidth={1.5}
              />
              <h2 className='font-display mt-6 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'>
                {t('Test compatibility at the model level')}
              </h2>
              <p className='text-muted-foreground mt-4 text-sm leading-7'>
                {t(
                  'Use the catalog as the source of truth for currently available model IDs. Then test the exact parameters and response fields your application consumes.'
                )}
              </p>
            </div>
            <div className='divide-border/50 border-border/50 divide-y border-y'>
              {MODEL_LEVEL_CHECKS.map((item) => (
                <p key={item} className='flex gap-3 py-5 text-sm leading-6'>
                  <CheckCircle2
                    aria-hidden='true'
                    className='text-primary mt-0.5 size-4 shrink-0'
                  />
                  {t(item)}
                </p>
              ))}
            </div>
          </div>
        </section>

        <section className='border-border/40 bg-muted/15 border-y px-6 py-24 md:py-32'>
          <div className='mx-auto max-w-4xl'>
            <h2 className='font-display text-center text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight'>
              {t('OpenAI-compatible API questions')}
            </h2>
            <div className='border-border/50 mt-12 divide-y border-y'>
              {CONTENT.faq.map((item) => (
                <details key={item.question} className='group'>
                  <summary className='focus-visible:ring-ring/40 flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden'>
                    {t(item.question)}
                    <CheckCircle2
                      aria-hidden='true'
                      className='text-muted-foreground group-open:text-primary size-4 shrink-0 transition-colors'
                    />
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
              {t('Start with one request you can inspect')}
            </h2>
            <p className='text-muted-foreground mt-4 max-w-xl text-sm leading-7'>
              {t(
                'Create a development key, choose an available model, and compare the response and usage data before increasing traffic.'
              )}
            </p>
            <div className='mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row'>
              <Link
                to='/sign-up'
                rel={getPublicAppLinkRel('/sign-up')}
                className={PRIMARY_CTA_CLASS}
              >
                {t('Create API account')}
              </Link>
              <Link to='/llm-cost-calculator' className={OUTLINE_CTA_CLASS}>
                {t('Estimate model cost')}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </PublicLayout>
  )
}
