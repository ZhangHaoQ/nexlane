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
  Check,
  CheckCircle2,
  Clipboard,
  KeyRound,
  Replace,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useState } from 'react'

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

const CONTENT = SOLUTION_STRUCTURED_CONTENT['openai-compatible-api']

const PYTHON_EXAMPLE = `from openai import OpenAI

client = OpenAI(
    api_key="YOUR_LAKELM_API_KEY",
    base_url="${SITE_ORIGIN}/v1",
)

response = client.chat.completions.create(
    model="replace-with-model-id",
    messages=[
        {"role": "system", "content": "Stay in character."},
        {"role": "user", "content": "Continue the scene."},
    ],
)

print(response.choices[0].message.content)`

const MIGRATION_STEPS = [
  {
    title: 'Replace the base URL',
    description: `Point the client at ${SITE_ORIGIN}/v1. Keep the API request on your server, not in browser or mobile client code.`,
  },
  {
    title: 'Use a LakeLM API key',
    description:
      'Create a separate key for each environment, store it as a server-side secret, and revoke it when the environment is retired.',
  },
  {
    title: 'Choose an available model ID',
    description:
      'Copy the exact model ID from the current catalog. Review endpoints, context, capabilities, and token pricing before testing.',
  },
  {
    title: 'Validate the behavior you depend on',
    description:
      'Test streaming, tools, JSON output, error handling, context limits, and model-specific parameters with representative requests.',
  },
] as const

const COMPATIBILITY_ROWS = [
  {
    item: 'Client method',
    familiar: 'client.chat.completions.create(...)',
    review: 'Keep the Chat Completions request shape shown here.',
  },
  {
    item: 'Base URL',
    familiar: 'OpenAI service URL',
    review: `${SITE_ORIGIN}/v1`,
  },
  {
    item: 'Authentication',
    familiar: 'Bearer API key',
    review: 'Use a LakeLM API key from your account.',
  },
  {
    item: 'Model',
    familiar: 'Provider model name',
    review: 'Use an exact ID from the LakeLM model catalog.',
  },
  {
    item: 'Advanced behavior',
    familiar: 'Streaming, tools, JSON, limits',
    review: 'Confirm support on the selected model before production.',
  },
] as const

function CopyablePythonExample() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  useEffect(() => {
    if (status === 'idle') return
    const timeoutId = window.setTimeout(() => setStatus('idle'), 2000)
    return () => window.clearTimeout(timeoutId)
  }, [status])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PYTHON_EXAMPLE)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }

  let buttonLabel = 'Copy'
  let announcement = ''
  if (status === 'copied') {
    buttonLabel = 'Copied'
    announcement = 'Python example copied'
  } else if (status === 'error') {
    buttonLabel = 'Try again'
    announcement = 'Could not copy the Python example. Try again.'
  }

  return (
    <div className='border-border/60 bg-background overflow-hidden rounded-2xl border shadow-[0_24px_80px_-52px_rgba(14,116,144,0.52)]'>
      <div className='border-border/50 flex min-h-14 items-center justify-between gap-4 border-b px-4 sm:px-5'>
        <div className='flex min-w-0 items-center gap-3'>
          <span className='bg-primary/10 text-primary rounded-md px-2 py-1 font-mono text-xs font-semibold'>
            Python
          </span>
          <span className='truncate text-sm font-semibold'>OpenAI client</span>
        </div>
        <button
          type='button'
          onClick={copy}
          className='text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/40 -mr-2 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none'
          aria-label='Copy Python example'
        >
          {status === 'copied' ? (
            <Check aria-hidden='true' className='size-4' />
          ) : (
            <Clipboard aria-hidden='true' className='size-4' />
          )}
          <span className='hidden sm:inline'>{buttonLabel}</span>
        </button>
        <span className='sr-only' role='status' aria-live='polite'>
          {announcement}
        </span>
      </div>
      <pre
        tabIndex={0}
        aria-label='OpenAI-compatible Python example'
        className='focus-visible:ring-ring/40 text-foreground/75 max-h-[34rem] overflow-auto p-5 font-mono text-[13px] leading-6 focus-visible:ring-2 focus-visible:outline-none sm:p-6 sm:text-sm'
      >
        <code>{PYTHON_EXAMPLE}</code>
      </pre>
    </div>
  )
}

export function OpenAICompatibleApi() {
  const pricingLinkPolicy = usePublicModuleLinkPolicy('pricing')

  return (
    <PublicLayout
      showMainContainer={false}
      headerProps={{ showLanguageSwitcher: false, translationLanguage: 'en' }}
    >
      <StructuredData
        id='lakelm-page-structured-data'
        data={createSolutionStructuredData('openai-compatible-api')}
        preserveExisting
      />
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <section className='relative overflow-hidden px-6 pt-28 pb-24 md:pt-36 md:pb-32'>
          <div
            aria-hidden
            className='bg-primary/10 pointer-events-none absolute top-[-20rem] left-[46%] size-[42rem] rounded-full blur-3xl'
          />
          <div className='relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20'>
            <div>
              <Link
                to='/docs'
                className='text-muted-foreground hover:text-foreground -ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium transition-colors'
              >
                <ArrowRight aria-hidden='true' className='size-4 rotate-180' />
                LakeLM developer guide
              </Link>
              <h1 className='mt-7 max-w-3xl text-[clamp(2.5rem,6vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance'>
                OpenAI-compatible API for Chat Completions
              </h1>
              <p className='text-muted-foreground mt-6 max-w-2xl text-base leading-8 text-pretty md:text-lg'>
                {CONTENT.summary}
              </p>
              <div className='mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap'>
                <Link
                  to='/docs'
                  className={cn(
                    buttonVariants(),
                    'group h-11 w-full px-5 text-sm sm:w-auto'
                  )}
                >
                  Open API quickstart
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
                    className={cn(
                      buttonVariants({ variant: 'outline' }),
                      'h-11 w-full px-5 text-sm sm:w-auto'
                    )}
                  >
                    Choose a model ID
                  </Link>
                ) : null}
              </div>
            </div>
            <CopyablePythonExample />
          </div>
        </section>

        <section className='border-border/40 border-y px-6'>
          <div className='divide-border/50 mx-auto grid max-w-6xl md:grid-cols-3 md:divide-x'>
            {[
              ['Base URL', `${SITE_ORIGIN}/v1`],
              ['Chat endpoint', 'POST /v1/chat/completions'],
              ['Authentication', 'Authorization: Bearer <API_KEY>'],
            ].map(([label, value]) => (
              <div key={label} className='py-6 md:px-7 md:first:pl-0'>
                <p className='text-muted-foreground text-sm font-medium'>
                  {label}
                </p>
                <code className='mt-2 block font-mono text-sm font-semibold break-all'>
                  {value}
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
                  className='size-8'
                  strokeWidth={1.5}
                />
                <h2 className='mt-6 text-2xl leading-tight font-bold tracking-tight text-balance md:text-4xl'>
                  Keep the familiar request shape, review what changes
                </h2>
                <p className='text-muted-foreground mt-5 max-w-lg text-sm leading-7 text-pretty md:text-base'>
                  Compatibility reduces migration work. It does not make every
                  provider, endpoint, parameter, or model behavior identical.
                </p>
              </div>
              <div className='border-border/60 overflow-hidden rounded-xl border'>
                <div className='bg-muted/25 text-muted-foreground hidden grid-cols-[0.58fr_1fr_1fr] gap-5 border-b px-5 py-3 text-sm font-medium sm:grid'>
                  <span>Integration detail</span>
                  <span>Familiar pattern</span>
                  <span>LakeLM review</span>
                </div>
                <div className='divide-border/50 divide-y'>
                  {COMPATIBILITY_ROWS.map((row) => (
                    <div
                      key={row.item}
                      className='grid gap-3 px-5 py-5 sm:grid-cols-[0.58fr_1fr_1fr] sm:gap-5'
                    >
                      <h3 className='text-sm font-semibold'>{row.item}</h3>
                      <p className='text-muted-foreground text-sm leading-6'>
                        {row.familiar}
                      </p>
                      <p className='text-sm leading-6'>{row.review}</p>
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
                className='size-8'
                strokeWidth={1.5}
              />
              <h2 className='mt-6 text-2xl font-bold tracking-tight text-balance md:text-3xl'>
                A production migration is four checks, not one URL change
              </h2>
              <p className='text-muted-foreground mt-4 text-sm leading-7'>
                Start with a development key and representative prompts. Move
                traffic only after the response and billing behavior match your
                expectations.
              </p>
            </div>
            <ol className='border-border/50 divide-border/50 divide-y border-y'>
              {MIGRATION_STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className='grid gap-3 py-5 sm:grid-cols-[42px_180px_1fr] sm:gap-5'
                >
                  <span className='font-mono text-sm tabular-nums'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className='text-sm font-semibold'>{step.title}</h3>
                  <p className='text-muted-foreground text-sm leading-6'>
                    {step.description}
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
                className='size-8'
                strokeWidth={1.5}
              />
              <h2 className='mt-6 text-2xl font-bold tracking-tight text-balance md:text-3xl'>
                Test compatibility at the model level
              </h2>
              <p className='text-muted-foreground mt-4 text-sm leading-7'>
                Use the catalog as the source of truth for currently available
                model IDs. Then test the exact parameters and response fields
                your application consumes.
              </p>
            </div>
            <div className='divide-border/50 border-border/50 divide-y border-y'>
              {[
                'Send the same prompt and sampling settings to each candidate.',
                'Confirm context limits, streaming, tools, and structured output separately.',
                'Record input tokens, output tokens, retries, latency, and errors.',
                'Keep a tested fallback model and avoid assuming identical output style.',
              ].map((item) => (
                <p key={item} className='flex gap-3 py-5 text-sm leading-6'>
                  <CheckCircle2
                    aria-hidden='true'
                    className='mt-0.5 size-4 shrink-0'
                  />
                  {item}
                </p>
              ))}
            </div>
          </div>
        </section>

        <section className='border-border/40 bg-muted/15 border-y px-6 py-24 md:py-32'>
          <div className='mx-auto max-w-4xl'>
            <h2 className='text-center text-2xl font-bold tracking-tight md:text-3xl'>
              OpenAI-compatible API questions
            </h2>
            <div className='border-border/50 mt-12 divide-y border-y'>
              {CONTENT.faq.map((item) => (
                <details key={item.question} className='group'>
                  <summary className='focus-visible:ring-ring/40 flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden'>
                    {item.question}
                    <CheckCircle2
                      aria-hidden='true'
                      className='text-muted-foreground group-open:text-primary size-4 shrink-0 transition-colors'
                    />
                  </summary>
                  <p className='text-muted-foreground max-w-3xl pb-6 text-sm leading-7'>
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className='px-6 py-20 md:py-28'>
          <div className='mx-auto flex max-w-4xl flex-col items-center text-center'>
            <h2 className='text-2xl font-bold tracking-tight text-balance md:text-3xl'>
              Start with one request you can inspect
            </h2>
            <p className='text-muted-foreground mt-4 max-w-xl text-sm leading-7'>
              Create a development key, choose an available model, and compare
              the response and usage data before increasing traffic.
            </p>
            <div className='mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row'>
              <Link
                to='/sign-up'
                rel={getPublicAppLinkRel('/sign-up')}
                className={cn(buttonVariants(), 'h-11 px-5 text-sm')}
              >
                Create API account
              </Link>
              <Link
                to='/llm-cost-calculator'
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-11 px-5 text-sm'
                )}
              >
                Estimate model cost
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer translationLanguage='en' />
    </PublicLayout>
  )
}
