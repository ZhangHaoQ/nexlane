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

import { getLobeIcon } from '@/lib/lobe-icon'
import type { ModuleLinkPolicy } from '@/lib/nav-modules'
import { getPublicAppLinkRel } from '@/lib/seo'
import { cn } from '@/lib/utils'

import { useHomeCatalog } from '../../hooks'
import { useHomeTranslation } from '../../use-home-translation'

// Shown only when the live catalog has no vendors to list.
const FALLBACK_PROVIDERS = [
  { name: 'OpenAI', icon: 'OpenAI' },
  { name: 'Anthropic', icon: 'Claude.Color' },
  { name: 'Google', icon: 'Gemini.Color' },
  { name: 'DeepSeek', icon: 'DeepSeek.Color' },
  { name: 'Qwen', icon: 'Qwen.Color' },
  { name: 'xAI', icon: 'Grok' },
  { name: 'Moonshot', icon: 'Moonshot' },
  { name: 'Mistral', icon: 'Mistral.Color' },
]
const MAX_PROVIDERS = 12

const ITEM_CLASS =
  'text-foreground/80 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold'

/** Provider strip under the hero, listing vendors from the live catalog. */
export function Providers(props: { pricingLinkPolicy: ModuleLinkPolicy }) {
  const { t } = useHomeTranslation()
  const catalog = useHomeCatalog()
  const canLink = props.pricingLinkPolicy.available
  const rel = getPublicAppLinkRel(
    '/pricing',
    !props.pricingLinkPolicy.indexable
  )
  const providers = catalog.vendors.length
    ? catalog.vendors.slice(0, MAX_PROVIDERS).map((vendor) => ({
        key: String(vendor.id),
        name: vendor.name,
        icon: vendor.icon || vendor.name,
        title: t('{{count}} models', { count: vendor.modelCount }),
      }))
    : FALLBACK_PROVIDERS.map((provider) => ({
        key: provider.name,
        name: provider.name,
        icon: provider.icon,
        title: undefined,
      }))
  if (catalog.isLoading) return null

  const isCompact = providers.length <= 3

  return (
    <section className='bg-muted/30 relative z-10 border-y px-4 py-5 sm:px-6'>
      <div
        className={cn(
          'mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3',
          isCompact && 'justify-center'
        )}
      >
        <h2 className='text-muted-foreground text-xs font-semibold tracking-[0.12em] uppercase'>
          {t('Models from')}
        </h2>
        <ul
          className={cn(
            'flex flex-wrap items-center gap-x-7 gap-y-1',
            isCompact && 'justify-center'
          )}
        >
          {providers.map((provider) => {
            const content = (
              <>
                {getLobeIcon(provider.icon, 20)}
                <span>{provider.name}</span>
                {isCompact && provider.title ? (
                  <span className='text-muted-foreground text-xs font-normal'>
                    · {provider.title}
                  </span>
                ) : null}
              </>
            )
            return (
              <li key={provider.key}>
                {canLink && catalog.vendors.length ? (
                  <Link
                    to='/pricing'
                    search={{ vendor: provider.name }}
                    rel={rel}
                    title={provider.title}
                    className={cn(
                      ITEM_CLASS,
                      'hover:text-foreground focus-visible:ring-ring/40 rounded-md transition-colors outline-none focus-visible:ring-2'
                    )}
                  >
                    {content}
                  </Link>
                ) : (
                  <span className={ITEM_CLASS}>{content}</span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
