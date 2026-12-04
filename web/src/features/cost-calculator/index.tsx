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
  Minus,
  Plus,
  RefreshCw,
  WalletCards,
} from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { LaneField } from '@/components/brand'
import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { StructuredData } from '@/components/structured-data'
import { buttonVariants } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import { getAvailableGroups } from '@/features/pricing/lib/model-helpers'
import { getTokenPriceUsdPerMillion } from '@/features/pricing/lib/price'
import type { PricingModel } from '@/features/pricing/types'
import { getLobeIcon } from '@/lib/lobe-icon'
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
  const { t } = useTranslation()
  // Buttons move by one unit of the value's second-highest digit, so 4000
  // steps by 100 and 30 by 1, instead of always crawling by 1.
  const magnitude = Math.floor(Math.log10(Math.max(props.value, 1)))
  const buttonStep = props.step ?? Math.max(1, 10 ** (magnitude - 1))
  const setClamped = (value: number) =>
    props.onChange(clampNumber(value, props.min, props.max))

  return (
    <div>
      <label htmlFor={props.id} className='block'>
        <span className='text-sm font-semibold'>{props.label}</span>
        <span className='text-muted-foreground mt-1 block text-sm leading-5'>
          {props.description}
        </span>
      </label>
      <div className={NUMBER_FIELD_CLASS}>
        <button
          type='button'
          aria-label={t('Decrease {{label}}', { label: props.label })}
          disabled={props.value <= props.min}
          onClick={() => setClamped(props.value - buttonStep)}
          className={STEPPER_BUTTON_CLASS}
        >
          <Minus aria-hidden='true' className='size-4' />
        </button>
        <input
          id={props.id}
          type='number'
          inputMode='numeric'
          min={props.min}
          max={props.max}
          step={props.step ?? 1}
          value={props.value}
          onChange={(event) => setClamped(Number(event.target.value))}
          className='h-full min-w-0 flex-1 bg-transparent text-center text-base tabular-nums outline-none'
        />
        <button
          type='button'
          aria-label={t('Increase {{label}}', { label: props.label })}
          disabled={props.value >= props.max}
          onClick={() => setClamped(props.value + buttonStep)}
          className={STEPPER_BUTTON_CLASS}
        >
          <Plus aria-hidden='true' className='size-4' />
        </button>
      </div>
    </div>
  )
}

const NUMBER_FIELD_CLASS =
  'border-input bg-background dark:bg-input/30 hover:border-foreground/20 focus-within:border-primary/60 focus-within:ring-primary/15 mt-3 flex h-11 items-center gap-1 rounded-lg border px-1 transition-colors focus-within:ring-3'
const STEPPER_BUTTON_CLASS =
  'text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/40 flex size-9 shrink-0 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-40'

const SELECT_TRIGGER_CLASS =
  'bg-background dark:bg-input/30 mt-3 w-full rounded-lg px-3 text-base data-[size=default]:h-11'
const SELECT_CONTENT_CLASS = 'max-h-80 p-1'
const SELECT_ITEM_CLASS = 'min-h-10 rounded-md py-2 pl-2.5'

/** Model row shared by the trigger and the list: icon, ID, vendor. */
function ModelOption(props: { model: PricingModel }) {
  const iconKey = props.model.icon || props.model.vendor_icon
  return (
    <span className='flex min-w-0 flex-1 items-center gap-2.5'>
      <span className='flex size-5 shrink-0 items-center justify-center'>
        {iconKey ? getLobeIcon(iconKey, 18) : null}
      </span>
      <span className='truncate font-mono text-sm'>
        {props.model.model_name}
      </span>
      {props.model.vendor_name ? (
        <span className='text-muted-foreground ml-auto shrink-0 pl-3 text-xs'>
          {props.model.vendor_name}
        </span>
      ) : null}
    </span>
  )
}

function GroupOption(props: { name: string; description?: string }) {
  return (
    <span className='flex min-w-0 flex-1 items-center gap-2'>
      <span className='font-mono text-sm'>{props.name}</span>
      {props.description ? (
        <span className='text-muted-foreground ml-auto truncate pl-3 text-xs'>
          {props.description}
        </span>
      ) : null}
    </span>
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
  const { t } = useTranslation()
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
        {t('Loading current model rates…')}
      </div>
    )
  } else if (error) {
    calculatorControls = (
      <div
        role='alert'
        className='border-border/50 bg-muted/20 mt-8 rounded-xl border px-5 py-8 text-center'
      >
        <p className='text-sm font-semibold'>
          {t('Current model rates could not be loaded.')}
        </p>
        <p className='text-muted-foreground mt-2 text-sm leading-6'>
          {t('Retry the catalog request before using this estimate.')}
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
          {t('Retry model rates')}
        </button>
      </div>
    )
  } else if (calculatorModels.length === 0) {
    calculatorControls = (
      <div className='border-border/50 bg-muted/20 mt-8 rounded-xl border px-5 py-8 text-center'>
        <p className='text-sm font-semibold'>
          {t('No standard token-priced models are currently available.')}
        </p>
        <p className='text-muted-foreground mt-2 text-sm leading-6'>
          {t(
            'Dynamic and per-request pricing is intentionally excluded because it cannot be represented by one token rate.'
          )}
        </p>
      </div>
    )
  } else {
    calculatorControls = (
      <div className='mt-8 space-y-7'>
        <div>
          <span id='calculator-model-label' className='text-sm font-semibold'>
            {t('Model')}
          </span>
          <span className='text-muted-foreground mt-1 block text-sm leading-5'>
            {t('Standard token-priced models from the current catalog.')}
          </span>
          <Select
            value={effectiveModelName}
            onValueChange={(value) => {
              if (value) setModelName(value)
            }}
          >
            <SelectTrigger
              aria-labelledby='calculator-model-label'
              className={SELECT_TRIGGER_CLASS}
            >
              <SelectValue>
                {selectedModel ? <ModelOption model={selectedModel} /> : null}
              </SelectValue>
            </SelectTrigger>
            <SelectContent
              alignItemWithTrigger={false}
              className={SELECT_CONTENT_CLASS}
            >
              {calculatorModels.map((model) => (
                <SelectItem
                  key={model.model_name}
                  value={model.model_name}
                  className={SELECT_ITEM_CLASS}
                >
                  <ModelOption model={model} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {availableGroups.length > 0 ? (
          <div>
            <span id='calculator-group-label' className='text-sm font-semibold'>
              {t('Billing group')}
            </span>
            <span className='text-muted-foreground mt-1 block text-sm leading-5'>
              {t('Use the group that will handle this traffic.')}
            </span>
            <Select
              value={effectiveGroup}
              onValueChange={(value) => {
                if (value) setGroup(value)
              }}
            >
              <SelectTrigger
                aria-labelledby='calculator-group-label'
                className={SELECT_TRIGGER_CLASS}
              >
                <SelectValue>
                  <GroupOption
                    name={effectiveGroup}
                    description={usableGroup[effectiveGroup]?.desc}
                  />
                </SelectValue>
              </SelectTrigger>
              <SelectContent
                alignItemWithTrigger={false}
                className={SELECT_CONTENT_CLASS}
              >
                {availableGroups.map((groupName) => (
                  <SelectItem
                    key={groupName}
                    value={groupName}
                    className={SELECT_ITEM_CLASS}
                  >
                    <GroupOption
                      name={groupName}
                      description={usableGroup[groupName]?.desc}
                    />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className='grid gap-6 sm:grid-cols-2'>
          <NumberField
            id='calculator-input-tokens'
            label={t('Input tokens per request')}
            description={t(
              'System prompt, context, history, and user message.'
            )}
            value={inputTokens}
            min={0}
            max={MAX_TOKENS_PER_REQUEST}
            onChange={setInputTokens}
          />
          <NumberField
            id='calculator-output-tokens'
            label={t('Output tokens per request')}
            description={t('Average generated tokens returned to the user.')}
            value={outputTokens}
            min={0}
            max={MAX_TOKENS_PER_REQUEST}
            onChange={setOutputTokens}
          />
          <NumberField
            id='calculator-requests'
            label={t('Requests per day')}
            description={t('Include expected retries and background calls.')}
            value={requestsPerDay}
            min={0}
            max={MAX_REQUESTS_PER_DAY}
            onChange={setRequestsPerDay}
          />
          <NumberField
            id='calculator-days'
            label={t('Active days per month')}
            description={t('Use 30 for a continuously available product.')}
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
    <PublicLayout showMainContainer={false}>
      <StructuredData
        id='nexlane-page-structured-data'
        data={createSolutionStructuredData('llm-cost-calculator')}
        preserveExisting
      />
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <section className='relative overflow-hidden px-6 pt-28 pb-20 md:pt-36 md:pb-28'>
          <LaneField glow className='opacity-80' />
          <div className='relative mx-auto max-w-5xl text-center'>
            <Link
              to='/pricing'
              className='text-primary inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-xs font-semibold tracking-[0.14em] uppercase transition-colors hover:opacity-80'
            >
              <ArrowRight aria-hidden='true' className='size-4 rotate-180' />
              {t('Nexlane model pricing')}
            </Link>
            <h1 className='font-display mx-auto mt-7 max-w-4xl text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.02] font-bold tracking-tight text-balance'>
              {t('LLM API cost calculator')}
            </h1>
            <p className='text-muted-foreground mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty'>
              {t(CONTENT.summary)}
            </p>
          </div>
        </section>

        <section className='px-6 pb-24 md:pb-32'>
          <div className='bg-card mx-auto grid max-w-6xl overflow-hidden rounded-2xl border shadow-xs lg:grid-cols-[1.08fr_0.92fr]'>
            <div className='p-5 sm:p-8 lg:p-10'>
              <div className='flex items-start gap-4'>
                <Calculator
                  aria-hidden='true'
                  className='mt-0.5 size-6 shrink-0'
                  strokeWidth={1.6}
                />
                <div>
                  <h2 className='font-display text-2xl font-bold tracking-tight'>
                    {t('Model and traffic assumptions')}
                  </h2>
                  <p className='text-muted-foreground mt-2 text-sm leading-6'>
                    {t(
                      'Rates come from the current public catalog. Adjust the inputs to match a measured production-like request.'
                    )}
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
                  <h2 className='font-display text-2xl font-bold tracking-tight'>
                    {t('Estimated model charges')}
                  </h2>
                  <p className='text-muted-foreground mt-2 text-sm leading-6'>
                    {t('USD estimate based on token charges only.')}
                  </p>
                </div>
              </div>

              <div
                aria-live='polite'
                className='border-border/50 mt-8 border-y'
              >
                {[
                  [t('Per request'), USD_FORMAT.format(perRequestCost)],
                  [t('Per day'), USD_FORMAT.format(dailyCost)],
                  [t('Per month'), USD_FORMAT.format(monthlyCost)],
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
                        index === 2 ? 'text-2xl' : 'text-lg'
                      )}
                    >
                      {value}
                    </strong>
                  </div>
                ))}
              </div>

              <dl className='mt-7 space-y-4 text-sm'>
                <div className='flex justify-between gap-5'>
                  <dt className='text-muted-foreground'>{t('Input rate')}</dt>
                  <dd className='font-mono font-medium tabular-nums'>
                    {hasRates ? `${RATE_FORMAT.format(inputRate)} / 1M` : '—'}
                  </dd>
                </div>
                <div className='flex justify-between gap-5'>
                  <dt className='text-muted-foreground'>{t('Output rate')}</dt>
                  <dd className='font-mono font-medium tabular-nums'>
                    {hasRates ? `${RATE_FORMAT.format(outputRate)} / 1M` : '—'}
                  </dd>
                </div>
                <div className='flex justify-between gap-5'>
                  <dt className='text-muted-foreground'>
                    {t('Monthly token volume')}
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
                  {t('Planning estimate, not a billing quote')}
                </p>
                <p className='text-muted-foreground mt-2 text-sm leading-6'>
                  {t(
                    'Actual charges can change with recorded token usage, cached tokens, retries, routing, billing rules, and model price updates. Verify production usage in your account records.'
                  )}
                </p>
              </div>

              {selectedModel ? (
                <Link
                  to='/pricing/$modelId'
                  params={{ modelId: selectedModel.model_name }}
                  className='group mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold'
                >
                  {t('Review selected model details')}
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
                className='text-primary size-8'
                strokeWidth={1.5}
              />
              <h2 className='font-display mt-6 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'>
                {t('Use measured conversations, not idealized prompts')}
              </h2>
              <p className='text-muted-foreground mt-4 text-sm leading-7'>
                {t(
                  'Conversation cost grows as history is retained. A realistic estimate includes the full request assembled by your application.'
                )}
              </p>
            </div>
            <div className='divide-border/50 border-border/50 divide-y border-y'>
              {[
                [
                  t('System and character instructions'),
                  t('Count the stable instructions sent with every request.'),
                ],
                [
                  t('Conversation history and memory'),
                  t(
                    'Include retained messages, summaries, retrieved facts, and tool results.'
                  ),
                ],
                [
                  t('Generated response length'),
                  t(
                    'Use measured output tokens from the response style your product requests.'
                  ),
                ],
                [
                  t('Retries and background calls'),
                  t(
                    'Add moderation, summarization, fallback, and retry traffic when it is part of the workflow.'
                  ),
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
            <h2 className='font-display text-center text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight'>
              {t('LLM cost calculator questions')}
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

        <section className='border-border/40 bg-muted/15 border-t px-6 py-20 md:py-28'>
          <div className='mx-auto flex max-w-4xl flex-col items-center text-center'>
            <h2 className='font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'>
              {t('Turn the estimate into a model test')}
            </h2>
            <p className='text-muted-foreground mt-4 max-w-xl text-sm leading-7'>
              {t(
                'Compare current models, send a representative request, and use recorded usage to replace assumptions with measured cost.'
              )}
            </p>
            <div className='mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row'>
              <Link
                to='/pricing'
                className={cn(
                  buttonVariants(),
                  'bg-primary text-primary-foreground hover:bg-primary/90 h-11 rounded-full px-6 text-sm hover:opacity-100'
                )}
              >
                {t('Compare model pricing')}
              </Link>
              <Link
                to='/sign-up'
                rel={getPublicAppLinkRel('/sign-up')}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-11 rounded-full px-6 text-sm'
                )}
              >
                {t('Create API account')}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </PublicLayout>
  )
}
