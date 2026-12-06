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
import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { AnimateInView } from '@/components/animate-in-view'
import { cn } from '@/lib/utils'

import { useHomeTranslation } from '../../use-home-translation'

/*
  Step playback adapted from the Bencho "Step player" block
  (https://bencho.dev/blocks/step-player, MIT, Copyright (c) 2026 Lorenzo
  Cabra): the current step's rule fills like a progress bar and hands over to
  the next one when it is full. The fill is a CSS animation, so pausing is one
  play-state change and nothing runs per frame.
*/

const STEP_DURATION_MS = 5200

/** Three-step quickstart: key, base URL, model. */
export function Steps() {
  const { t } = useHomeTranslation()
  const steps = [
    {
      title: t('Create an API key'),
      body: t('Sign up and create a key for your project in the console.'),
    },
    {
      title: t('Change the base URL'),
      body: t(
        'Point your OpenAI or Anthropic SDK at Nexlane. The rest of your code stays the same.'
      ),
    },
    {
      title: t('Choose a model'),
      body: t(
        'Change the model name to try another provider. Track the cost and latency of each request in the console.'
      ),
    },
  ]

  const sectionRef = useRef<HTMLElement | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [isHovering, setIsHovering] = useState(false)
  const [isOnScreen, setIsOnScreen] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    setReduceMotion(query.matches)
    const onChange = () => setReduceMotion(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  // Only play while the section is on screen.
  useEffect(() => {
    const element = sectionRef.current
    if (!element || typeof IntersectionObserver === 'undefined') {
      setIsOnScreen(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsOnScreen(Boolean(entry?.isIntersecting)),
      { threshold: 0.35 }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const isRunning = isPlaying && isOnScreen && !isHovering && !reduceMotion

  return (
    <section
      ref={sectionRef}
      className='relative z-10 px-4 py-20 sm:px-6 md:py-24'
    >
      <div className='mx-auto max-w-6xl'>
        <AnimateInView className='flex items-center justify-between gap-4'>
          <h2 className='font-display text-[clamp(1.6rem,3vw,2.25rem)] leading-tight font-bold tracking-tight'>
            {t('Up and running in three steps')}
          </h2>
          {reduceMotion ? null : (
            <button
              type='button'
              onClick={() => setIsPlaying((playing) => !playing)}
              aria-label={isPlaying ? t('Pause steps') : t('Play steps')}
              className='bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none active:scale-95'
            >
              {isPlaying ? (
                <Pause className='size-4' aria-hidden='true' />
              ) : (
                <Play className='size-4 translate-x-px' aria-hidden='true' />
              )}
            </button>
          )}
        </AnimateInView>
        <ol
          className='mt-10 grid gap-8 md:grid-cols-3 md:gap-6'
          onPointerEnter={() => setIsHovering(true)}
          onPointerLeave={() => setIsHovering(false)}
        >
          {steps.map((step, index) => {
            const isActive = !reduceMotion && index === activeIndex
            const isDone = reduceMotion || index < activeIndex
            return (
              <AnimateInView
                as='li'
                key={step.title}
                delay={index * 80}
                className='flex flex-col'
              >
                <button
                  type='button'
                  onClick={() => setActiveIndex(index)}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={t('Step {{number}}: {{title}}', {
                    number: index + 1,
                    title: step.title,
                  })}
                  className='focus-visible:ring-ring -my-2 rounded-sm py-2 focus-visible:ring-2 focus-visible:outline-none'
                >
                  <span
                    aria-hidden='true'
                    className='bg-foreground/15 relative block h-0.5 overflow-hidden rounded-full'
                  >
                    {isActive ? (
                      <span
                        key={activeIndex}
                        className='bg-foreground absolute inset-0 origin-left rounded-full'
                        style={{
                          animation: `home-step-fill ${STEP_DURATION_MS}ms linear both`,
                          animationPlayState: isRunning ? 'running' : 'paused',
                        }}
                        onAnimationEnd={() =>
                          setActiveIndex(
                            (current) => (current + 1) % steps.length
                          )
                        }
                      />
                    ) : (
                      <span
                        className={cn(
                          'bg-foreground absolute inset-0 origin-left rounded-full transition-transform duration-500 ease-out motion-reduce:transition-none',
                          isDone ? 'scale-x-100' : 'scale-x-0'
                        )}
                      />
                    )}
                  </span>
                </button>
                {/* Clicking the text jumps too; the rule above is the
                    keyboard target. */}
                <div
                  onClick={() => setActiveIndex(index)}
                  className={cn(
                    'flex cursor-pointer flex-col gap-3 pt-5 transition-opacity duration-300 motion-reduce:transition-none',
                    reduceMotion || isActive
                      ? 'opacity-100'
                      : 'opacity-55 hover:opacity-80'
                  )}
                >
                  <span className='text-primary font-mono text-sm'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className='text-xl font-semibold'>{step.title}</h3>
                  <p className='text-muted-foreground text-[15px] leading-7'>
                    {step.body}
                  </p>
                </div>
              </AnimateInView>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
