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
  Calculator,
  CheckCircle2,
  Info,
  RefreshCw,
  WalletCards,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { StructuredData } from '@/components/structured-data'
import { buttonVariants } from '@/components/ui/button'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import { getAvailableGroups } from '@/features/pricing/lib/model-helpers'
import { getTokenPriceUsdPerMillion } from '@/features/pricing/lib/price'
import type { PricingModel } from '@/features/pricing/types'
import { getPublicAppLinkRel } from '@/lib/seo'
import {
  createSolutionStructuredData,
  SOLUTION_STRUCTURED_CONTENT,
} from '@/lib/solution-structured-data'
import { cn } from '@/lib/utils'

const CONTENT = SOLUTION_STRUCTURED_CONTENT['llm-cost-calculator']
const MAX_TOKENS_PER_REQUEST = 10_000_000
const MAX_REQUESTS_PER_DAY = 100_000_000

const USD_FORMAT = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
})

const RATE_FORMAT = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
})

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

function NumberField(props: {
  id: string
  label: string
  description: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}) {
  return (
    <label htmlFor={props.id} className='block'>
      <span className='text-sm font-semibold'>{props.label}</span>
      <span className='text-muted-foreground mt-1 block text-sm leading-5'>
        {props.description}
      </span>
      <input
        id={props.id}
        type='number'
        inputMode='numeric'
        min={props.min}
        max={props.max}
        step={props.step ?? 1}
        value={props.value}
        onChange={(event) =>
          props.onChange(
            clampNumber(Number(event.target.value), props.min, props.max)
          )
        }
        className='border-input bg-background focus-visible:ring-ring mt-3 h-11 w-full rounded-md border px-3 text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
      />
    </label>
  )
}

function isCalculatorModel(model: PricingModel): boolean {
  return (
    model.quota_type === 0 &&
    model.billing_mode !== 'tiered_expr' &&
    Number.isFinite(model.model_ratio) &&
    Number.isFinite(model.completion_ratio) &&
    model.model_ratio >= 0 &&
    model.completion_ratio >= 0
  )
}

export function LlmCostCalculator() {
  const { models, usableGroup, isLoading, error, refetch } = usePricingData()
  const [modelName, setModelName] = useState('')
  const [group, setGroup] = useState('')
  const [inputTokens, setInputTokens] = useState(4000)
  const [outputTokens, setOutputTokens] = useState(800)
  const [requestsPerDay, setRequestsPerDay] = useState(1000)
  const [daysPerMonth, setDaysPerMonth] = useState(30)

  const calculatorModels = useMemo(
    () =>
      models
        .filter(isCalculatorModel)
        .sort((left, right) =>
          left.model_name.localeCompare(right.model_name, 'en')
        ),
    [models]
  )

  const selectedModel = useMemo(
    () =>
      calculatorModels.find((model) => model.model_name === modelName) ||
      calculatorModels[0] ||
      null,
    [calculatorModels, modelName]
  )
  const effectiveModelName = selectedModel?.model_name || ''

  const availableGroups = useMemo(
    () => (selectedModel ? getAvailableGroups(selectedModel, usableGroup) : []),
    [selectedModel, usableGroup]
  )

  const effectiveGroup = availableGroups.includes(group)
    ? group
    : availableGroups[0] || ''

  const inputRate = selectedModel
    ? getTokenPriceUsdPerMillion(
        selectedModel,
        'input',
        effectiveGroup || undefined
      )
    : Number.NaN
  const outputRate = selectedModel
    ? getTokenPriceUsdPerMillion(
        selectedModel,
        'output',
        effectiveGroup || undefined
      )
    : Number.NaN
  const hasRates = Number.isFinite(inputRate) && Number.isFinite(outputRate)
  const perRequestCost = hasRates
    ? (inputTokens / 1_000_000) * inputRate +
      (outputTokens / 1_000_000) * outputRate
    : 0
  const dailyCost = perRequestCost * requestsPerDay
  const monthlyCost = dailyCost * daysPerMonth
  const monthlyTokens =
    (inputTokens + outputTokens) * requestsPerDay * daysPerMonth

  let calculatorControls: ReactNode
  if (isLoading) {
    calculatorControls = (
      <div
        role='status'
        className='border-border/50 bg-muted/20 mt-8 rounded-xl border px-5 py-12 text-center text-sm'
      >
        Loading current model rates…
      </div>
    )
  } else if (error) {
    calculatorControls = (
      <div
        role='alert'
        className='border-border/50 bg-muted/20 mt-8 rounded-xl border px-5 py-8 text-center'
      >
        <p className='text-sm font-semibold'>
          Current model rates could not be loaded.
        </p>
        <p className='text-muted-foreground mt-2 text-sm leading-6'>
          Retry the catalog request before using this estimate.
        </p>
        <button
          type='button'
          onClick={() => void refetch()}
          className={cn(
            buttonVariants({ variant: 'outline' }),
            'mt-5 h-11 px-4 text-sm'
          )}
        >
          <RefreshCw aria-hidden='true' className='size-4' />
          Retry model rates
        </button>
      </div>
    )
  } else if (calculatorModels.length === 0) {
    calculatorControls = (
      <div className='border-border/50 bg-muted/20 mt-8 rounded-xl border px-5 py-8 text-center'>
        <p className='text-sm font-semibold'>
          No standard token-priced models are currently available.
        </p>
        <p className='text-muted-foreground mt-2 text-sm leading-6'>
          Dynamic and per-request pricing is intentionally excluded because it
          cannot be represented by one token rate.
        </p>
      </div>
    )
  } else {
    calculatorControls = (
      <div className='mt-8 space-y-7'>
        <label htmlFor='calculator-model' className='block'>
          <span className='text-sm font-semibold'>Model</span>
          <span className='text-muted-foreground mt-1 block text-sm leading-5'>
            Standard token-priced models from the current catalog.
          </span>
          <select
            id='calculator-model'
            value={effectiveModelName}
            onChange={(event) => setModelName(event.target.value)}
            className='border-input bg-background focus-visible:ring-ring mt-3 h-11 w-full rounded-md border px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
          >
            {calculatorModels.map((model) => (
              <option key={model.model_name} value={model.model_name}>
                {model.model_name}
                {model.vendor_name ? ` · ${model.vendor_name}` : ''}
              </option>
            ))}
          </select>
        </label>

        {availableGroups.length > 0 ? (
          <label htmlFor='calculator-group' className='block'>
            <span className='text-sm font-semibold'>Billing group</span>
            <span className='text-muted-foreground mt-1 block text-sm leading-5'>
              Use the group that will handle this traffic.
            </span>
            <select
              id='calculator-group'
              value={effectiveGroup}
              onChange={(event) => setGroup(event.target.value)}
              className='border-input bg-background focus-visible:ring-ring mt-3 h-11 w-full rounded-md border px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
            >
              {availableGroups.map((groupName) => (
                <option key={groupName} value={groupName}>
                  {groupName}
                  {usableGroup[groupName]?.desc
                    ? ` · ${usableGroup[groupName].desc}`
                    : ''}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <div className='grid gap-6 sm:grid-cols-2'>
          <NumberField
            id='calculator-input-tokens'
            label='Input tokens per request'
            description='System prompt, context, history, and user message.'
            value={inputTokens}
            min={0}
            max={MAX_TOKENS_PER_REQUEST}
            onChange={setInputTokens}
          />
          <NumberField
            id='calculator-output-tokens'
            label='Output tokens per request'
            description='Average generated tokens returned to the user.'
            value={outputTokens}
            min={0}
            max={MAX_TOKENS_PER_REQUEST}
            onChange={setOutputTokens}
          />
          <NumberField
            id='calculator-requests'
            label='Requests per day'
            description='Include expected retries and background calls.'
            value={requestsPerDay}
            min={0}
            max={MAX_REQUESTS_PER_DAY}
            onChange={setRequestsPerDay}
          />
          <NumberField
            id='calculator-days'
            label='Active days per month'
            description='Use 30 for a continuously available product.'
            value={daysPerMonth}
            min={1}
            max={31}
            onChange={setDaysPerMonth}
          />
        </div>
      </div>
    )
  }

  return (
    <PublicLayout
      showMainContainer={false}
      headerProps={{ showLanguageSwitcher: false, translationLanguage: 'en' }}
    >
      <StructuredData
        id='lakelm-page-structured-data'
        data={createSolutionStructuredData('llm-cost-calculator')}
        preserveExisting
      />
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <section className='relative overflow-hidden px-6 pt-28 pb-20 md:pt-36 md:pb-28'>
          <div
            aria-hidden
            className='bg-primary/10 pointer-events-none absolute top-[-20rem] left-[46%] size-[42rem] rounded-full blur-3xl'
          />
          <div className='relative mx-auto max-w-5xl text-center'>
            <Link
              to='/pricing'
              className='text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium transition-colors'
            >
              <ArrowRight aria-hidden='true' className='size-4 rotate-180' />
              LakeLM model pricing
            </Link>
            <h1 className='mx-auto mt-7 max-w-4xl text-[clamp(2.5rem,6vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance'>
              LLM API cost calculator
            </h1>
            <p className='text-muted-foreground mx-auto mt-6 max-w-2xl text-base leading-8 text-pretty md:text-lg'>
              {CONTENT.summary}
            </p>
          </div>
        </section>

        <section className='px-6 pb-24 md:pb-32'>
          <div className='border-border/60 mx-auto grid max-w-6xl overflow-hidden rounded-2xl border lg:grid-cols-[1.08fr_0.92fr]'>
            <div className='p-5 sm:p-8 lg:p-10'>
              <div className='flex items-start gap-4'>
                <Calculator
                  aria-hidden='true'
                  className='mt-0.5 size-6 shrink-0'
                  strokeWidth={1.6}
                />
                <div>
                  <h2 className='text-xl font-bold tracking-tight sm:text-2xl'>
                    Model and traffic assumptions
                  </h2>
                  <p className='text-muted-foreground mt-2 text-sm leading-6'>
                    Rates come from the current public catalog. Adjust the
                    inputs to match a measured production-like request.
                  </p>
                </div>
              </div>

              {calculatorControls}
            </div>

            <div className='border-border/60 bg-muted/15 border-t p-5 sm:p-8 lg:border-t-0 lg:border-l lg:p-10'>
              <div className='flex items-start gap-4'>
                <WalletCards
                  aria-hidden='true'
                  className='mt-0.5 size-6 shrink-0'
                  strokeWidth={1.6}
                />
                <div>
                  <h2 className='text-xl font-bold tracking-tight sm:text-2xl'>
                    Estimated model charges
                  </h2>
                  <p className='text-muted-foreground mt-2 text-sm leading-6'>
                    USD estimate based on token charges only.
                  </p>
                </div>
              </div>

              <div
                aria-live='polite'
                className='border-border/50 mt-8 border-y'
              >
                {[
                  ['Per request', USD_FORMAT.format(perRequestCost)],
                  ['Per day', USD_FORMAT.format(dailyCost)],
                  ['Per month', USD_FORMAT.format(monthlyCost)],
                ].map(([label, value], index) => (
                  <div
                    key={label}
                    className={cn(
                      'flex items-baseline justify-between gap-6 py-5',
                      index > 0 && 'border-border/50 border-t'
                    )}
                  >
                    <span className='text-muted-foreground text-sm font-medium'>
                      {label}
                    </span>
                    <strong
                      className={cn(
                        'font-mono font-semibold tracking-tight tabular-nums',
                        label === 'Per month' ? 'text-2xl' : 'text-lg'
                      )}
                    >
                      {value}
                    </strong>
                  </div>
                ))}
              </div>

              <dl className='mt-7 space-y-4 text-sm'>
                <div className='flex justify-between gap-5'>
                  <dt className='text-muted-foreground'>Input rate</dt>
                  <dd className='font-mono font-medium tabular-nums'>
                    {hasRates ? `${RATE_FORMAT.format(inputRate)} / 1M` : '—'}
                  </dd>
                </div>
                <div className='flex justify-between gap-5'>
                  <dt className='text-muted-foreground'>Output rate</dt>
                  <dd className='font-mono font-medium tabular-nums'>
                    {hasRates ? `${RATE_FORMAT.format(outputRate)} / 1M` : '—'}
                  </dd>
                </div>
                <div className='flex justify-between gap-5'>
                  <dt className='text-muted-foreground'>
                    Monthly token volume
                  </dt>
                  <dd className='font-mono font-medium tabular-nums'>
                    {new Intl.NumberFormat('en-US', {
                      notation: 'compact',
                      maximumFractionDigits: 2,
                    }).format(monthlyTokens)}
                  </dd>
                </div>
              </dl>

              <div className='border-border/50 bg-background mt-8 rounded-xl border p-4'>
                <p className='flex gap-3 text-sm font-semibold'>
                  <Info aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
                  Planning estimate, not a billing quote
                </p>
                <p className='text-muted-foreground mt-2 text-sm leading-6'>
                  Actual charges can change with recorded token usage, cached
                  tokens, retries, routing, billing rules, and model price
                  updates. Verify production usage in your account records.
                </p>
              </div>

              {selectedModel ? (
                <Link
                  to='/pricing/$modelId'
                  params={{ modelId: selectedModel.model_name }}
                  className='group mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold'
                >
                  Review selected model details
                  <ArrowRight
                    aria-hidden='true'
                    className='size-4 transition-transform group-hover:translate-x-0.5'
                  />
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        <section className='border-border/40 bg-muted/15 border-y px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.72fr_1.28fr] lg:gap-24'>
            <div>
              <CheckCircle2
                aria-hidden='true'
                className='size-8'
                strokeWidth={1.5}
              />
              <h2 className='mt-6 text-2xl font-bold tracking-tight text-balance md:text-3xl'>
                Use measured conversations, not idealized prompts
              </h2>
              <p className='text-muted-foreground mt-4 text-sm leading-7'>
                Conversation cost grows as history is retained. A realistic
                estimate includes the full request assembled by your
                application.
              </p>
            </div>
            <div className='divide-border/50 border-border/50 divide-y border-y'>
              {[
                [
                  'System and character instructions',
                  'Count the stable instructions sent with every request.',
                ],
                [
                  'Conversation history and memory',
                  'Include retained messages, summaries, retrieved facts, and tool results.',
                ],
                [
                  'Generated response length',
                  'Use measured output tokens from the response style your product requests.',
                ],
                [
                  'Retries and background calls',
                  'Add moderation, summarization, fallback, and retry traffic when it is part of the workflow.',
                ],
              ].map(([title, description]) => (
                <div
                  key={title}
                  className='grid gap-3 py-5 sm:grid-cols-[190px_1fr] sm:gap-8'
                >
                  <h3 className='text-sm font-semibold'>{title}</h3>
                  <p className='text-muted-foreground text-sm leading-6'>
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className='px-6 py-24 md:py-32'>
          <div className='mx-auto max-w-4xl'>
            <h2 className='text-center text-2xl font-bold tracking-tight md:text-3xl'>
              LLM cost calculator questions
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

        <section className='border-border/40 bg-muted/15 border-t px-6 py-20 md:py-28'>
          <div className='mx-auto flex max-w-4xl flex-col items-center text-center'>
            <h2 className='text-2xl font-bold tracking-tight text-balance md:text-3xl'>
              Turn the estimate into a model test
            </h2>
            <p className='text-muted-foreground mt-4 max-w-xl text-sm leading-7'>
              Compare current models, send a representative request, and use
              recorded usage to replace assumptions with measured cost.
            </p>
            <div className='mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row'>
              <Link
                to='/pricing'
                className={cn(buttonVariants(), 'h-11 px-5 text-sm')}
              >
                Compare model pricing
              </Link>
              <Link
                to='/sign-up'
                rel={getPublicAppLinkRel('/sign-up')}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-11 px-5 text-sm'
                )}
              >
                Create API account
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer translationLanguage='en' />
    </PublicLayout>
  )
}
