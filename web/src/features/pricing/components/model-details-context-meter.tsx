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
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { formatCatalogTokenCount } from '../lib/model-helpers'

/*
  Visual language adapted from the Bencho "Context meter" block
  (https://bencho.dev/blocks/context-meter, MIT, Copyright (c) 2026 Lorenzo
  Cabra): one stacked bar with outer corners at its ends and tight inner
  corners where pieces meet, chips that light their own piece, and a figure
  whose characters pop in when it changes.
*/

type MeterPart = {
  id: 'input' | 'output'
  label: string
  tokens: number
  color: string
}

const OUTER_RADIUS = 6
const INNER_RADIUS = 2

function PopFigure(props: { text: string }) {
  const reduceMotion = useReducedMotion()
  // Keyed by the whole figure, so a new value replays the entrance.
  const characters = Array.from(props.text, (character, position) => ({
    character,
    position,
    key: `${props.text}-${position}`,
  }))
  return (
    <span aria-hidden className='inline-flex'>
      {characters.map(({ character, position, key }) => (
        <motion.span
          key={key}
          className='inline-block'
          initial={
            reduceMotion
              ? false
              : { y: '0.18em', opacity: 0, filter: 'blur(2px)' }
          }
          animate={{ y: '0em', opacity: 1, filter: 'blur(0px)' }}
          transition={{
            duration: 0.5,
            ease: [0.34, 1.45, 0.64, 1],
            delay: position * 0.05,
          }}
        >
          {character}
        </motion.span>
      ))}
    </span>
  )
}

/**
 * Context window as one bar: the room left for the prompt and the most the
 * model may write back. Renders nothing when the catalog has no context size.
 */
export function ModelDetailsContextMeter(props: {
  contextLength?: number
  maxOutputTokens?: number
}) {
  const { t } = useTranslation()
  const [activePart, setActivePart] = useState<MeterPart['id'] | null>(null)
  const contextLength = props.contextLength ?? 0
  const contextLabel = formatCatalogTokenCount(contextLength)
  if (!contextLabel || contextLength <= 0) return null

  const maxOutput = props.maxOutputTokens ?? 0
  const hasOutputSplit = maxOutput > 0 && maxOutput < contextLength
  const parts: MeterPart[] = hasOutputSplit
    ? [
        {
          id: 'input',
          label: t('Input'),
          tokens: contextLength - maxOutput,
          color: '#3d7bff',
        },
        {
          id: 'output',
          label: t('Max output'),
          tokens: maxOutput,
          color: '#d77bf2',
        },
      ]
    : [
        {
          id: 'input',
          label: t('Context'),
          tokens: contextLength,
          color: '#3d7bff',
        },
      ]

  const shownPart = parts.find((part) => part.id === activePart)
  const figure = shownPart
    ? (formatCatalogTokenCount(shownPart.tokens) ?? contextLabel)
    : contextLabel

  return (
    <div className='border-b px-4 py-4 sm:px-5'>
      <div className='flex items-baseline justify-between gap-3'>
        <span className='text-muted-foreground text-xs'>
          {t('Context window')}
        </span>
        <span className='text-muted-foreground text-xs'>
          {shownPart ? shownPart.label : null}
        </span>
      </div>
      <div className='mt-1 flex items-baseline gap-1.5'>
        <span className='text-foreground text-3xl leading-8 font-medium'>
          <span className='sr-only'>{figure}</span>
          <PopFigure text={figure} />
        </span>
        <span className='text-muted-foreground text-sm'>{t('tokens')}</span>
      </div>

      <div
        className='mt-3 flex h-8 gap-[3px]'
        onPointerLeave={() => setActivePart(null)}
      >
        {parts.map((part, index) => {
          const startRadius = index === 0 ? OUTER_RADIUS : INNER_RADIUS
          const endRadius =
            index === parts.length - 1 ? OUTER_RADIUS : INNER_RADIUS
          return (
            <span
              key={part.id}
              className='block min-w-[3px] transition-[background-color,flex-grow] duration-300 ease-out motion-reduce:transition-none'
              style={{
                flexGrow: part.tokens,
                flexBasis: 0,
                backgroundColor:
                  activePart !== null && activePart !== part.id
                    ? `color-mix(in srgb, ${part.color} 34%, var(--card))`
                    : part.color,
                borderTopLeftRadius: startRadius,
                borderBottomLeftRadius: startRadius,
                borderTopRightRadius: endRadius,
                borderBottomRightRadius: endRadius,
              }}
              onPointerEnter={() => setActivePart(part.id)}
            />
          )
        })}
      </div>

      {parts.length > 1 ? (
        <div className='mt-3 flex flex-wrap gap-1.5'>
          {parts.map((part) => (
            <button
              key={part.id}
              type='button'
              className={cn(
                'bg-muted/70 text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none',
                activePart === part.id && 'bg-muted text-foreground'
              )}
              aria-pressed={activePart === part.id}
              onPointerEnter={() => setActivePart(part.id)}
              onPointerLeave={() => setActivePart(null)}
              onFocus={() => setActivePart(part.id)}
              onBlur={() => setActivePart(null)}
            >
              <span
                aria-hidden
                className='size-2 rounded-[3px]'
                style={{ backgroundColor: part.color }}
              />
              {part.label}
              <span className='font-mono tabular-nums'>
                {formatCatalogTokenCount(part.tokens)}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
