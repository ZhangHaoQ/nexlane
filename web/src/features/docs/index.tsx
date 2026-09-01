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
  ListChecks,
  LockKeyhole,
  MessageSquareCode,
} from 'lucide-react'
import { useEffect, useState } from 'react'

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
import { SITE_ORIGIN } from '@/lib/site-identity'
import { cn } from '@/lib/utils'

const CURL_REQUEST = `export LAKELM_API_KEY="replace-with-your-key"

curl ${SITE_ORIGIN}/v1/chat/completions \\
  -H "Authorization: Bearer $LAKELM_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "replace-with-model-id",
    "messages": [
      {
        "role": "system",
        "content": "Stay in character and never speak for the user."
      },
      {
        "role": "user",
        "content": "Start the scene at the last train platform."
      }
    ]
  }'`

const PYTHON_REQUEST = `import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["LAKELM_API_KEY"],
    base_url="${SITE_ORIGIN}/v1",
)

response = client.chat.completions.create(
    model="replace-with-model-id",
    messages=[
        {
            "role": "system",
            "content": "Stay in character and never speak for the user.",
        },
        {
            "role": "user",
            "content": "Start the scene at the last train platform.",
        },
    ],
)

print(response.choices[0].message.content)`

const CONSOLE_WORKFLOW = [
  {
    icon: ListChecks,
    title: 'Compare models with the request in mind',
    description:
      'Review current input and output pricing, context details, endpoints, capabilities, and availability. Copy the exact model ID only after it fits the prompt and parameters you plan to send.',
    link: { label: 'Browse the model catalog', href: '/pricing' },
  },
  {
    icon: KeyRound,
    title: 'Keep environments on separate API keys',
    description:
      'Create clearly named credentials for development and production, apply the available controls, and revoke a key when it should no longer send traffic.',
    link: { label: 'Manage API keys', href: '/keys' },
  },
  {
    icon: MessageSquareCode,
    title: 'Trace model usage after each request',
    description:
      'Use the recorded model, input and output tokens, cost, timing, and request ID to investigate unexpected behavior and estimate the cost of a complete conversation.',
    link: { label: 'Review usage records', href: '/usage-logs' },
  },
] as const

const QUICKSTART_SECTIONS = [
  { href: '#first-request', label: 'First request' },
  { href: '#developer-workflow', label: 'Account workflow' },
  { href: '#python-client', label: 'Python client' },
  { href: '#production-checklist', label: 'Production checklist' },
  { href: '#quickstart-faq', label: 'Quickstart FAQ' },
] as const

function CopyableCode(props: {
  label: string
  language: string
  code: string
}) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>(
    'idle'
  )

  useEffect(() => {
    if (copyStatus === 'idle') return
    const timeoutId = window.setTimeout(() => setCopyStatus('idle'), 2000)
    return () => window.clearTimeout(timeoutId)
  }, [copyStatus])

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(props.code)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }

  let copyLabel = 'Copy'
  let copyAnnouncement = ''
  if (copyStatus === 'copied') {
    copyLabel = 'Copied'
    copyAnnouncement = `${props.label} copied`
  } else if (copyStatus === 'error') {
    copyLabel = 'Try again'
    copyAnnouncement = `Could not copy ${props.label}. Try again.`
  }

  return (
    <div className='border-border/60 bg-background overflow-hidden rounded-2xl border shadow-[0_24px_80px_-52px_rgba(14,116,144,0.52)]'>
      <div className='border-border/50 flex min-h-14 items-center justify-between gap-4 border-b px-4 sm:px-5'>
        <div className='flex min-w-0 items-center gap-3'>
          <span className='bg-primary/10 text-primary rounded-md px-2 py-1 font-mono text-xs font-semibold tracking-wide'>
            {props.language}
          </span>
          <span className='truncate text-sm font-semibold'>{props.label}</span>
        </div>
        <button
          type='button'
          onClick={copyCode}
          className='text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/40 -mr-2 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none'
          aria-label={`Copy ${props.label}`}
        >
          {copyStatus === 'copied' ? (
            <Check aria-hidden='true' className='size-4' />
          ) : (
            <Clipboard aria-hidden='true' className='size-4' />
          )}
          <span className='hidden sm:inline'>{copyLabel}</span>
        </button>
        <span className='sr-only' role='status' aria-live='polite'>
          {copyAnnouncement}
        </span>
      </div>
      <pre
        tabIndex={0}
        aria-label={props.label}
        className='focus-visible:ring-ring/40 text-foreground/75 max-h-[34rem] overflow-auto p-5 font-mono text-[13px] leading-6 focus-visible:ring-2 focus-visible:outline-none sm:p-6 sm:text-sm'
      >
        <code>{props.code}</code>
      </pre>
    </div>
  )
}

export function ApiQuickstart() {
  const pricingLinkPolicy = usePublicModuleLinkPolicy('pricing')

  return (
    <PublicLayout
      showMainContainer={false}
      headerProps={{ showLanguageSwitcher: false, translationLanguage: 'en' }}
    >
      <StructuredData
        id='lakelm-page-structured-data'
        data={DOCS_STRUCTURED_DATA}
        preserveExisting
      />
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <section className='relative overflow-hidden px-6 pt-28 pb-20 md:pt-36 md:pb-28'>
          <div
            aria-hidden
            className='bg-primary/10 pointer-events-none absolute top-[-20rem] left-[46%] size-[42rem] rounded-full blur-3xl'
          />
          <div className='relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20'>
            <div>
              <Link
                to='/'
                className='text-muted-foreground hover:text-foreground -ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium transition-colors'
              >
                <ArrowRight className='size-4 rotate-180' />
                LakeLM developer guide
              </Link>
              <h1 className='mt-7 max-w-3xl text-[clamp(2.5rem,6vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance'>
                {DOCS_STRUCTURED_CONTENT.howToName}
              </h1>
              <p className='text-muted-foreground mt-6 max-w-2xl text-base leading-8 text-pretty md:text-lg'>
                Create an API key, choose an available model, and call Chat
                Completions with the same roleplay or character-chat prompt you
                plan to test in your product.
              </p>
              <div className='mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap'>
                <Link
                  to='/sign-up'
                  rel={getPublicAppLinkRel('/sign-up')}
                  className={cn(
                    buttonVariants(),
                    'group h-11 w-full px-5 text-sm sm:w-auto'
                  )}
                >
                  Create API account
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
                    Browse model IDs
                  </Link>
                ) : null}
              </div>
              <Link
                to='/openai-compatible-api'
                className='text-muted-foreground hover:text-foreground group mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium transition-colors'
              >
                Migrating an existing OpenAI client?
                <ArrowRight
                  aria-hidden='true'
                  className='size-4 transition-transform group-hover:translate-x-0.5'
                />
              </Link>
            </div>
            <CopyableCode
              label='Chat Completions cURL request'
              language='cURL'
              code={CURL_REQUEST}
            />
          </div>
        </section>

        <section className='border-border/40 border-y px-6'>
          <div className='divide-border/50 mx-auto grid max-w-6xl md:grid-cols-3 md:divide-x'>
            {[
              {
                label: 'Base URL',
                value: `${SITE_ORIGIN}/v1`,
              },
              {
                label: 'Chat endpoint',
                value: 'POST /v1/chat/completions',
              },
              {
                label: 'Authentication',
                value: 'Authorization: Bearer <API_KEY>',
              },
            ].map((item) => (
              <div key={item.label} className='py-6 md:px-7 md:first:pl-0'>
                <p className='text-muted-foreground text-sm font-medium'>
                  {item.label}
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
              On this page
            </span>
            {QUICKSTART_SECTIONS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className='text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/40 inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none'
              >
                {item.label}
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
                className='mt-6 scroll-mt-24 text-2xl leading-tight font-bold tracking-tight text-balance outline-none md:text-4xl'
              >
                First request in four steps
              </h2>
              <p className='text-muted-foreground mt-5 max-w-lg text-sm leading-7 text-pretty md:text-base'>
                Keep the first test small and observable. Confirm the request,
                response, token usage, and selected model before adding your
                full conversation history.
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
                    <h3 className='text-base font-semibold'>{item.title}</h3>
                    <p className='text-muted-foreground mt-2 max-w-2xl text-sm leading-6'>
                      {item.description}
                    </p>
                  </div>
                  {'link' in item &&
                  item.link &&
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
                      {item.link.label}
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
              <p className='text-primary text-sm font-semibold tracking-[0.16em] uppercase'>
                One developer workflow
              </p>
              <h2
                id='developer-workflow'
                tabIndex={-1}
                className='mt-5 scroll-mt-24 text-2xl leading-tight font-bold tracking-tight text-balance outline-none md:text-4xl'
              >
                Move from model selection to day-to-day API operation
              </h2>
              <p className='text-muted-foreground mt-5 max-w-2xl text-sm leading-7 text-pretty md:text-base'>
                A first response only proves the connection. LakeLM keeps the
                model catalog, API key management, and usage records close to
                the same developer account so you can evaluate, operate, and
                troubleshoot the integration with less guesswork.
              </p>
            </div>

            <div className='border-border/50 mt-14 grid border-y lg:grid-cols-3 lg:divide-x'>
              {CONSOLE_WORKFLOW.map((item) => (
                <article
                  key={item.title}
                  className='border-border/50 flex flex-col border-b py-8 last:border-b-0 lg:border-b-0 lg:px-8 lg:first:pl-0 lg:last:pr-0'
                >
                  <item.icon
                    aria-hidden='true'
                    className='text-primary size-6'
                    strokeWidth={1.5}
                  />
                  <h3 className='mt-6 text-lg leading-7 font-semibold text-balance'>
                    {item.title}
                  </h3>
                  <p className='text-muted-foreground mt-3 flex-1 text-sm leading-7'>
                    {item.description}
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
                      {item.link.label}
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
                className='mt-6 scroll-mt-24 text-2xl leading-tight font-bold tracking-tight text-balance outline-none md:text-4xl'
              >
                Use the same endpoint from an OpenAI client
              </h2>
              <p className='text-muted-foreground mt-5 max-w-xl text-sm leading-7 text-pretty md:text-base'>
                Set the client base URL to LakeLM, keep the API key in an
                environment variable, and use an exact model ID from the current
                catalog. Models can differ in supported parameters and context
                behavior, so validate the request you will run in production.
              </p>
              <div className='border-border/50 mt-8 divide-y border-y'>
                {[
                  'Use server-side environment variables or a secret manager.',
                  'Keep the system message separate from user content.',
                  'Handle non-success responses, timeouts, and empty outputs.',
                ].map((item) => (
                  <p key={item} className='flex gap-3 py-4 text-sm leading-6'>
                    <CheckCircle2 className='text-primary mt-1 size-4 shrink-0' />
                    <span>{item}</span>
                  </p>
                ))}
              </div>
            </div>
            <CopyableCode
              label='Python Chat Completions request'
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
                className='mt-6 scroll-mt-24 text-2xl font-bold tracking-tight text-balance outline-none md:text-3xl'
              >
                Before production traffic
              </h2>
              <p className='text-muted-foreground mt-4 max-w-lg text-sm leading-7'>
                A successful response proves the connection. Production
                readiness also depends on key handling, product-specific
                evaluation, model availability, cost controls, and your data
                policy.
              </p>
            </div>
            <div className='border-border/50 divide-border/50 divide-y border-y'>
              {[
                {
                  icon: KeyRound,
                  title: 'Separate development and production keys',
                  description:
                    'Use distinct credentials, set appropriate limits, rotate exposed keys, and avoid sharing one key across unrelated products.',
                },
                {
                  icon: MessageSquareCode,
                  title: 'Test realistic multi-turn conversations',
                  description:
                    'Compare candidates with the same character rules, sampling settings, history length, correction cases, and review criteria.',
                },
                {
                  icon: ListChecks,
                  title: 'Measure full-session cost and failure handling',
                  description:
                    'Include input history, output length, retries, timeouts, moderation, and fallbacks in the cost and reliability plan.',
                },
              ].map((item) => (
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
                    <h3 className='font-semibold'>{item.title}</h3>
                    <p className='text-muted-foreground mt-2 text-sm leading-6'>
                      {item.description}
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
              className='scroll-mt-24 text-center text-2xl font-bold tracking-tight text-balance outline-none md:text-3xl'
            >
              LakeLM API quickstart questions
            </h2>
            <div className='border-border/50 mt-12 divide-y border-y'>
              {DOCS_FAQ_ITEMS.map((item) => (
                <details key={item.question} className='group'>
                  <summary className='focus-visible:ring-ring/40 flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden'>
                    {item.question}
                    <CheckCircle2 className='text-muted-foreground group-open:text-primary size-4 shrink-0 transition-colors' />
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
              Choose a model, then test your own conversation
            </h2>
            <p className='text-muted-foreground mt-4 max-w-xl text-sm leading-7'>
              Start with current pricing and model details. Keep the prompt and
              review criteria fixed while you compare candidates.
            </p>
            <div className='mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap'>
              {pricingLinkPolicy.available ? (
                <Link
                  to='/pricing'
                  rel={getPublicAppLinkRel(
                    '/pricing',
                    !pricingLinkPolicy.indexable
                  )}
                  className={cn(buttonVariants(), 'group h-11 px-5 text-sm')}
                >
                  Browse models and pricing
                  <ArrowRight
                    aria-hidden='true'
                    className='size-4 transition-transform group-hover:translate-x-0.5'
                  />
                </Link>
              ) : null}
              <Link
                to='/roleplay-ai-api'
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-11 px-5 text-sm'
                )}
              >
                Read roleplay API guide
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer translationLanguage='en' />
    </PublicLayout>
  )
}
