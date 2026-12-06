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
import { Minus, Plus } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Input } from '@/components/ui/input'

/*
  Adapted from the Bencho "Rolling counter" block
  (https://bencho.dev/blocks/rolling-counter, MIT, Copyright (c) 2026 Lorenzo
  Cabra): a number between a minus and a plus whose digits roll like an
  odometer, up when it grows and down when it shrinks. Holding a button
  repeats faster the longer it is held; pressing the number turns it into a
  plain field for typing.
*/

const MAX_AMOUNT = 999_999
const FIRST_REPEAT_MS = 380
const FASTEST_REPEAT_MS = 45

type TopupAmountStepperProps = {
  value: number
  min: number
  onChange: (amount: number) => void
  autoFocus?: boolean
}

export function TopupAmountStepper(props: TopupAmountStepperProps) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(String(props.value))
  const [direction, setDirection] = useState<1 | -1>(1)
  const lastValue = useRef(props.value)
  const repeatTimer = useRef<number | null>(null)
  // The latest value for the hold-to-repeat loop, which outlives renders.
  const valueRef = useRef(props.value)
  valueRef.current = props.value

  useEffect(() => {
    if (props.value !== lastValue.current) {
      setDirection(props.value > lastValue.current ? 1 : -1)
      lastValue.current = props.value
    }
  }, [props.value])

  useEffect(() => {
    if (!isEditing) setDraft(String(props.value))
  }, [isEditing, props.value])

  useEffect(
    () => () => {
      if (repeatTimer.current !== null) window.clearTimeout(repeatTimer.current)
    },
    []
  )

  const stopRepeat = () => {
    if (repeatTimer.current !== null) window.clearTimeout(repeatTimer.current)
    repeatTimer.current = null
  }

  // Step once now, then keep stepping while held, a little faster each time.
  const startRepeat = (delta: 1 | -1) => {
    stopRepeat()
    let interval = FIRST_REPEAT_MS
    const tick = () => {
      const next = Math.min(
        MAX_AMOUNT,
        Math.max(props.min, valueRef.current + delta)
      )
      if (next === valueRef.current) return
      props.onChange(next)
      repeatTimer.current = window.setTimeout(tick, interval)
      interval = Math.max(FASTEST_REPEAT_MS, interval * 0.78)
    }
    tick()
  }

  const commitDraft = () => {
    const parsed = Number.parseInt(draft, 10)
    const next = Number.isFinite(parsed)
      ? Math.min(MAX_AMOUNT, Math.max(props.min, parsed))
      : props.min
    props.onChange(next)
    setIsEditing(false)
  }

  const text = String(props.value)
  // Keyed by place counted from the right, so a new leading digit never
  // shifts the keys of the digits already there.
  const digits = Array.from(text, (character, position) => ({
    character,
    place: text.length - 1 - position,
  }))

  const stepButtonClass =
    'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring inline-flex size-11 shrink-0 touch-none items-center justify-center rounded-full transition-colors select-none focus-visible:ring-2 focus-visible:outline-none active:scale-95 disabled:pointer-events-none disabled:opacity-40'

  return (
    <div className='flex items-center gap-2 rounded-2xl border p-1.5'>
      <button
        type='button'
        className={stepButtonClass}
        aria-label={t('Decrease amount')}
        disabled={props.value <= props.min}
        onPointerDown={(event) => {
          event.preventDefault()
          startRepeat(-1)
        }}
        onPointerUp={stopRepeat}
        onPointerLeave={stopRepeat}
        onPointerCancel={stopRepeat}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            props.onChange(Math.max(props.min, props.value - 1))
          }
        }}
      >
        <Minus className='size-4' aria-hidden='true' />
      </button>

      <div className='flex h-11 min-w-0 flex-1 items-center justify-center'>
        {isEditing ? (
          <Input
            id='topup-amount'
            type='number'
            inputMode='numeric'
            aria-label={t('Custom Amount')}
            value={draft}
            min={props.min}
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitDraft()
              if (event.key === 'Escape') setIsEditing(false)
            }}
            className='h-11 rounded-xl border-0 text-center text-2xl font-medium tabular-nums shadow-none focus-visible:ring-0'
          />
        ) : (
          <button
            type='button'
            id='topup-amount'
            autoFocus={props.autoFocus}
            onClick={() => setIsEditing(true)}
            aria-label={t('Custom Amount: {{amount}}. Press to type', {
              amount: props.value,
            })}
            className='focus-visible:ring-ring flex h-11 min-w-24 cursor-text items-center justify-center rounded-xl px-3 text-2xl font-medium tabular-nums focus-visible:ring-2 focus-visible:outline-none'
          >
            <span aria-hidden='true' className='flex overflow-hidden'>
              {digits.map(({ character, place }) => (
                <span
                  key={`place-${place}`}
                  className='relative inline-block h-[1.2em] overflow-hidden leading-[1.2em]'
                >
                  <AnimatePresence initial={false} mode='popLayout'>
                    <motion.span
                      key={character}
                      className='block'
                      initial={
                        reduceMotion
                          ? false
                          : { y: direction > 0 ? '100%' : '-100%', opacity: 0 }
                      }
                      animate={{ y: '0%', opacity: 1 }}
                      exit={
                        reduceMotion
                          ? { opacity: 0, transition: { duration: 0 } }
                          : { y: direction > 0 ? '-100%' : '100%', opacity: 0 }
                      }
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {character}
                    </motion.span>
                  </AnimatePresence>
                </span>
              ))}
            </span>
          </button>
        )}
      </div>

      <button
        type='button'
        className={stepButtonClass}
        aria-label={t('Increase amount')}
        disabled={props.value >= MAX_AMOUNT}
        onPointerDown={(event) => {
          event.preventDefault()
          startRepeat(1)
        }}
        onPointerUp={stopRepeat}
        onPointerLeave={stopRepeat}
        onPointerCancel={stopRepeat}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            props.onChange(Math.min(MAX_AMOUNT, props.value + 1))
          }
        }}
      >
        <Plus className='size-4' aria-hidden='true' />
      </button>
    </div>
  )
}
