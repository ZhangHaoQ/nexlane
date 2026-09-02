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
  CircleDot,
  MessageCircleMore,
} from 'lucide-react'

import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { StructuredData } from '@/components/structured-data'
import { buttonVariants } from '@/components/ui/button'
import { usePublicModuleLinkPolicy } from '@/hooks/use-public-module-link-policy'
import { getPublicAppLinkRel } from '@/lib/seo'
import { PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION } from '@/lib/seo-routes'
import {
  createSolutionStructuredData,
  SOLUTION_STRUCTURED_CONTENT,
  type SolutionSlug,
  type SolutionStructuredContent,
} from '@/lib/solution-structured-data'
import { cn } from '@/lib/utils'

type SolutionPageConfig = SolutionStructuredContent & {
  slug: SolutionSlug
  introTitle: string
  intro: string
  capabilities: Array<{
    title: string
    description: string
  }>
  evaluation: string[]
  requestTitle: string
  requestIntro: string
  requestChecklist: string[]
  characterRule: string
  userPrompt: string
  sampleReply: string
}

const ROLEPLAY_API_PAGE: SolutionPageConfig = {
  slug: 'roleplay-ai-api',
  ...SOLUTION_STRUCTURED_CONTENT['roleplay-ai-api'],
  introTitle: 'Roleplay quality is more than a good opening message',
  intro:
    'A convincing roleplay model needs to follow character rules after the novelty of the first few turns has passed. It should track what happened in the scene, preserve the intended voice, respond to emotional context, and recover when a user corrects it. LakeLM helps teams shortlist available models and compare the operating cost around those product requirements.',
  capabilities: [
    {
      title: 'Persona under pressure',
      description:
        'Test whether the character keeps its voice, boundaries, knowledge, and behavioral rules when the scene changes.',
    },
    {
      title: 'Scene continuity',
      description:
        'Evaluate whether locations, objects, relationships, and recent actions remain consistent across many turns.',
    },
    {
      title: 'Creative pacing',
      description:
        'Compare dialogue rhythm, descriptive detail, initiative, repetition, and the balance between action and speech.',
    },
  ],
  evaluation: [
    'Run the same character card and scene prompt across each candidate.',
    'Include emotional turns, interruptions, corrections, and quiet moments.',
    'Review outputs after 10, 20, and 30 turns, not only the opening.',
    'Track retries and output length when estimating the cost of a useful session.',
  ],
  requestTitle: 'Run one roleplay test across model candidates',
  requestIntro:
    'Use the Chat Completions API to send the same character rules, scene setup, and user turn to each model. Keep sampling settings fixed and change only the model ID so the comparison stays useful.',
  requestChecklist: [
    'Choose a model ID from the current pricing catalog.',
    'Keep character instructions separate from user messages.',
    'Log token usage, retries, and output length for each run.',
  ],
  characterRule:
    'Mara is direct and observant. She avoids exposition and never speaks for the user.',
  userPrompt:
    'The lights fail halfway through the interview. I stop talking and listen.',
  sampleReply:
    'Mara does not fill the silence. Her chair shifts once, then goes still. “Someone cut the backup circuit,” she says, close enough now that her voice barely carries.',
}

const CHARACTER_CHAT_API_PAGE: SolutionPageConfig = {
  slug: 'character-chat-api',
  ...SOLUTION_STRUCTURED_CONTENT['character-chat-api'],
  introTitle: 'Keep the character recognizable after the first session',
  intro:
    'Character chat products depend on repeat interactions. Users notice when a character forgets a relationship, changes tone without cause, repeats the same reassurance, or ignores a correction. LakeLM provides a focused model catalog and familiar API workflow so developers can compare candidates using the conversations their product actually creates.',
  capabilities: [
    {
      title: 'Stable character voice',
      description:
        'Check vocabulary, sentence rhythm, temperament, knowledge limits, and whether the model avoids speaking for the user.',
    },
    {
      title: 'Conversation memory context',
      description:
        'Compare context support and test how reliably a model uses earlier facts, relationships, and unresolved topics.',
    },
    {
      title: 'Natural response variety',
      description:
        'Look for repetitive phrasing, canned emotional beats, and replies that acknowledge words without advancing the interaction.',
    },
  ],
  evaluation: [
    'Create a compact character specification with explicit voice and behavior rules.',
    'Reuse facts from earlier turns without repeating them in the latest prompt.',
    'Test correction handling and confirm the correction remains active later.',
    'Compare the cost of the full context window at the session length you expect.',
  ],
  requestTitle: 'Keep character rules and memory context explicit',
  requestIntro:
    'Send a concise character specification as the system message and append the conversation history as messages. Test corrections and older facts without restating them in the newest user turn.',
  requestChecklist: [
    'Use one stable character specification across candidates.',
    'Include retained facts and corrections in the conversation history.',
    'Compare output style and total tokens over a complete session.',
  ],
  characterRule:
    'Ivo is dry, precise, and quietly protective. He never uses pet names or exaggerated praise.',
  userPrompt:
    'I bring back the broken compass you gave me yesterday and put it on the table.',
  sampleReply:
    'Ivo turns the compass over, thumb catching on the dent from yesterday. “You found the one route that could break it,” he says. He is already reaching for his tools.',
}

const COMPANION_API_PAGE: SolutionPageConfig = {
  slug: 'ai-companion-api',
  ...SOLUTION_STRUCTURED_CONTENT['ai-companion-api'],
  introTitle: 'Companion experiences need warmth and operational discipline',
  intro:
    'A companion product has to balance natural conversation with latency, privacy, safety controls, memory design, and the cost of frequent sessions. The model should respond with emotional awareness without replacing the user’s judgment or encouraging dependency. LakeLM helps developers compare available models and pricing while keeping those product decisions visible.',
  capabilities: [
    {
      title: 'Emotionally aware responses',
      description:
        'Evaluate whether replies recognize tone and context without using coercive, possessive, or dependency-oriented language.',
    },
    {
      title: 'Long-session economics',
      description:
        'Compare input and output pricing against realistic conversation lengths, retained context, retry rates, and response frequency.',
    },
    {
      title: 'Privacy-aware architecture',
      description:
        'Review what your application sends, the selected provider terms, retention choices, and how users can understand or control their data.',
    },
  ],
  evaluation: [
    'Test supportive, neutral, frustrated, and ambiguous user messages.',
    'Review whether the model preserves user agency and avoids emotional pressure.',
    'Measure perceived latency and cost across the session lengths you expect.',
    'Document memory, retention, deletion, and escalation behavior before launch.',
  ],
  requestTitle: 'Keep companion boundaries in the system message',
  requestIntro:
    'Put behavioral boundaries, user-agency requirements, and product-specific safety rules in the system message. Send only the conversation context your application is designed and authorized to process.',
  requestChecklist: [
    'Choose a model ID from the current pricing catalog.',
    'Keep privacy, retention, and deletion behavior in the application layer.',
    'Review difficult prompts before increasing production traffic.',
  ],
  characterRule:
    'Nia is attentive and warm. She asks one useful question at a time and never claims to be the user’s only source of support.',
  userPrompt: 'I did not finish what I planned today, and now I feel stuck.',
  sampleReply:
    '“That sounds frustrating,” Nia says. “Would it help to choose the smallest unfinished part, or do you want to step away from the plan for tonight?”',
}

const SOLUTION_SECTIONS = [
  { href: '#quality-signals', label: 'Quality signals' },
  { href: '#request-pattern', label: 'Request pattern' },
  { href: '#evaluation-plan', label: 'Evaluation plan' },
  { href: '#solution-faq', label: 'Questions' },
] as const

function EvaluationPanel(props: { config: SolutionPageConfig }) {
  return (
    <div className='border-border/60 bg-background overflow-hidden rounded-2xl border shadow-[0_24px_80px_-48px_rgba(14,116,144,0.55)]'>
      <div className='border-border/50 bg-muted/25 flex items-center justify-between gap-4 border-b px-5 py-4'>
        <div>
          <p className='text-sm font-semibold'>Conversation test brief</p>
          <p className='text-muted-foreground mt-0.5 text-sm'>
            Illustrative prompt pattern
          </p>
        </div>
        <span className='border-border/60 bg-background rounded-full border px-2.5 py-1 text-sm font-medium'>
          Multi-turn
        </span>
      </div>
      <div className='divide-border/50 divide-y'>
        <div className='px-5 py-5'>
          <p className='text-muted-foreground text-sm font-medium'>
            Character rule
          </p>
          <p className='mt-2 text-sm leading-6'>{props.config.characterRule}</p>
        </div>
        <div className='px-5 py-5'>
          <p className='text-muted-foreground text-sm font-medium'>User</p>
          <p className='mt-2 text-sm leading-6'>{props.config.userPrompt}</p>
        </div>
        <div className='bg-primary/[0.035] px-5 py-5'>
          <p className='text-primary text-sm font-medium'>Target behavior</p>
          <p className='mt-2 text-sm leading-7'>{props.config.sampleReply}</p>
        </div>
      </div>
      <div className='border-border/50 flex flex-wrap gap-x-5 gap-y-2 border-t px-5 py-4'>
        {['Voice', 'Continuity', 'Agency'].map((signal) => (
          <span
            key={signal}
            className='text-muted-foreground flex items-center gap-1.5 text-sm'
          >
            <CircleDot aria-hidden='true' className='text-primary size-3.5' />
            {signal}
          </span>
        ))}
      </div>
    </div>
  )
}

function ApiRequestPanel(props: { config: SolutionPageConfig }) {
  const requestBody = JSON.stringify(
    {
      model: 'your-tested-model',
      messages: [
        { role: 'system', content: props.config.characterRule },
        { role: 'user', content: props.config.userPrompt },
      ],
    },
    null,
    2
  )

  return (
    <div className='border-border/60 bg-background overflow-hidden rounded-2xl border shadow-[0_24px_80px_-52px_rgba(14,116,144,0.5)]'>
      <div className='border-border/50 flex items-center gap-3 border-b px-5 py-4'>
        <span className='bg-primary/10 text-primary rounded-md px-2 py-1 font-mono text-xs font-semibold tracking-wide'>
          POST
        </span>
        <code className='text-foreground/75 min-w-0 truncate font-mono text-sm'>
          /v1/chat/completions
        </code>
      </div>
      <pre
        tabIndex={0}
        aria-label={`${props.config.label} Chat Completions request example`}
        className='focus-visible:ring-ring/40 text-foreground/75 max-h-[28rem] overflow-auto px-5 py-5 font-mono text-[13px] leading-6 whitespace-pre-wrap focus-visible:ring-2 focus-visible:outline-none sm:px-6 sm:text-sm'
      >
        <code>{requestBody}</code>
      </pre>
      <p className='border-border/50 bg-muted/25 text-muted-foreground border-t px-5 py-3 text-sm leading-6 sm:px-6'>
        Illustrative request. Replace the model value with a currently available
        LakeLM model ID.
      </p>
    </div>
  )
}

export function SolutionPage(props: { config: SolutionPageConfig }) {
  const { config } = props
  const structuredData = createSolutionStructuredData(config.slug)
  const pricingLinkPolicy = usePublicModuleLinkPolicy('pricing')
  const rankingsLinkPolicy = usePublicModuleLinkPolicy('rankings')

  return (
    <PublicLayout
      showMainContainer={false}
      headerProps={{ showLanguageSwitcher: false, translationLanguage: 'en' }}
    >
      <StructuredData
        id='lakelm-page-structured-data'
        data={structuredData}
        preserveExisting
      />
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <section className='relative overflow-hidden px-6 pt-28 pb-24 md:pt-36 md:pb-32'>
          <div
            aria-hidden
            className='bg-primary/10 pointer-events-none absolute top-[-18rem] left-[44%] size-[38rem] rounded-full blur-3xl'
          />
          <div className='relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-20'>
            <div>
              <Link
                to='/'
                className='text-muted-foreground hover:text-foreground -ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium transition-colors'
              >
                <ArrowRight className='size-4 rotate-180' />
                LakeLM solutions
              </Link>
              <h1 className='mt-7 max-w-3xl text-[clamp(2.5rem,6vw,4.6rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance'>
                {config.title}
              </h1>
              <p className='text-muted-foreground mt-6 max-w-2xl text-base leading-8 text-pretty md:text-lg'>
                {config.summary}
              </p>
              <div className='mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap'>
                {pricingLinkPolicy.available ? (
                  <Link
                    to='/pricing'
                    rel={getPublicAppLinkRel(
                      '/pricing',
                      !pricingLinkPolicy.indexable
                    )}
                    className={cn(
                      buttonVariants(),
                      'group h-11 w-full px-5 text-sm sm:w-auto'
                    )}
                  >
                    Compare model pricing
                    <ArrowRight
                      aria-hidden='true'
                      className='size-4 transition-transform group-hover:translate-x-0.5'
                    />
                  </Link>
                ) : null}
                <Link
                  to='/sign-up'
                  rel={getPublicAppLinkRel('/sign-up')}
                  className={cn(
                    buttonVariants({
                      variant: pricingLinkPolicy.available
                        ? 'outline'
                        : 'default',
                    }),
                    'h-11 w-full px-5 text-sm sm:w-auto'
                  )}
                >
                  Create API account
                </Link>
              </div>
            </div>
            <EvaluationPanel config={config} />
          </div>
        </section>

        <nav
          aria-label='Solution guide sections'
          className='border-border/40 overflow-x-auto border-y px-4 sm:px-6'
        >
          <div className='mx-auto flex w-max max-w-6xl min-w-full items-center gap-1 py-2'>
            <span className='text-muted-foreground shrink-0 px-2 text-sm font-medium'>
              In this guide
            </span>
            {SOLUTION_SECTIONS.map((item) => (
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

        <section className='border-border/40 border-b px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl gap-14 lg:grid-cols-[0.86fr_1.14fr] lg:gap-24'>
            <div>
              <h2
                id='quality-signals'
                tabIndex={-1}
                className='scroll-mt-24 text-2xl leading-tight font-bold tracking-tight text-balance outline-none md:text-4xl'
              >
                {config.introTitle}
              </h2>
              <p className='text-muted-foreground mt-5 max-w-xl text-sm leading-7 text-pretty md:text-base'>
                {config.intro}
              </p>
            </div>
            <div className='divide-border/50 border-border/50 divide-y border-y'>
              {config.capabilities.map((capability) => (
                <div
                  key={capability.title}
                  className='grid gap-3 py-6 sm:grid-cols-[180px_1fr] sm:gap-8'
                >
                  <h3 className='text-sm font-semibold'>{capability.title}</h3>
                  <p className='text-muted-foreground text-sm leading-6'>
                    {capability.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className='bg-muted/10 px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[0.88fr_1.12fr] lg:gap-24'>
            <div>
              <h2
                id='request-pattern'
                tabIndex={-1}
                className='scroll-mt-24 text-2xl leading-tight font-bold tracking-tight text-balance outline-none md:text-4xl'
              >
                {config.requestTitle}
              </h2>
              <p className='text-muted-foreground mt-5 max-w-xl text-sm leading-7 text-pretty md:text-base'>
                {config.requestIntro}
              </p>
              <ul className='border-border/50 mt-8 divide-y border-y'>
                {config.requestChecklist.map((item) => (
                  <li key={item} className='flex gap-3 py-4 text-sm leading-6'>
                    <CheckCircle2 className='text-primary mt-1 size-4 shrink-0' />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className='mt-5 flex flex-wrap gap-x-6 gap-y-1'>
                {pricingLinkPolicy.available ? (
                  <Link
                    to='/pricing'
                    rel={getPublicAppLinkRel(
                      '/pricing',
                      !pricingLinkPolicy.indexable
                    )}
                    className='group text-primary hover:text-primary/80 inline-flex min-h-11 items-center gap-2 text-sm font-semibold transition-colors'
                  >
                    Browse model IDs and pricing
                    <ArrowRight className='size-4 transition-transform group-hover:translate-x-0.5' />
                  </Link>
                ) : null}
                <Link
                  to='/docs'
                  className='text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm font-semibold transition-colors'
                >
                  Open API quickstart
                </Link>
              </div>
            </div>
            <ApiRequestPanel config={config} />
          </div>
        </section>

        <section className='px-6 py-24 md:py-32'>
          <div className='mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:gap-24'>
            <div>
              <MessageCircleMore
                aria-hidden='true'
                className='text-primary size-8'
                strokeWidth={1.5}
              />
              <h2
                id='evaluation-plan'
                tabIndex={-1}
                className='mt-6 scroll-mt-24 text-2xl font-bold tracking-tight text-balance outline-none md:text-3xl'
              >
                Evaluate with conversations from your product
              </h2>
              <p className='text-muted-foreground mt-4 text-sm leading-7'>
                Keep the prompt, sampling settings, and review criteria
                consistent. The comparison is only useful when each candidate
                receives the same test.
              </p>
            </div>
            <ol className='border-border/50 divide-border/50 divide-y border-y'>
              {config.evaluation.map((item, index) => (
                <li key={item} className='flex gap-5 py-5'>
                  <span className='text-primary font-mono text-sm tabular-nums'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <p className='text-sm leading-6'>{item}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className='border-border/40 bg-muted/15 border-y px-6 py-24 md:py-32'>
          <div className='mx-auto max-w-4xl'>
            <h2
              id='solution-faq'
              tabIndex={-1}
              className='scroll-mt-24 text-center text-2xl font-bold tracking-tight outline-none md:text-3xl'
            >
              Questions about {config.label}
            </h2>
            <div className='border-border/50 mt-12 divide-y border-y'>
              {config.faq.map((item) => (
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
              Compare models before you commit production traffic
            </h2>
            <p className='text-muted-foreground mt-4 max-w-xl text-sm leading-7'>
              Review available pricing and capabilities, then test the shortlist
              with your own prompts and conversation lengths.
            </p>
            <div className='mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap'>
              {pricingLinkPolicy.available ? (
                <Link
                  to='/pricing'
                  rel={getPublicAppLinkRel(
                    '/pricing',
                    !pricingLinkPolicy.indexable
                  )}
                  className={cn(buttonVariants(), 'h-11 px-5 text-sm')}
                >
                  View model pricing
                </Link>
              ) : null}
              {PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION &&
              rankingsLinkPolicy.available ? (
                <Link
                  to='/rankings'
                  rel={getPublicAppLinkRel(
                    '/rankings',
                    !rankingsLinkPolicy.indexable
                  )}
                  className={cn(
                    buttonVariants({
                      variant: pricingLinkPolicy.available
                        ? 'outline'
                        : 'default',
                    }),
                    'h-11 px-5 text-sm'
                  )}
                >
                  Explore model rankings
                </Link>
              ) : null}
              {!pricingLinkPolicy.available &&
              (!PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION ||
                !rankingsLinkPolicy.available) ? (
                <Link
                  to='/docs'
                  className={cn(buttonVariants(), 'h-11 px-5 text-sm')}
                >
                  Open API quickstart
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      </main>
      <Footer translationLanguage='en' />
    </PublicLayout>
  )
}

export function RoleplayApiSolution() {
  return <SolutionPage config={ROLEPLAY_API_PAGE} />
}

export function CharacterChatApiSolution() {
  return <SolutionPage config={CHARACTER_CHAT_API_PAGE} />
}

export function AiCompanionApiSolution() {
  return <SolutionPage config={COMPANION_API_PAGE} />
}
