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
import type { CSSProperties } from 'react'

import { DEFAULT_TOKEN_UNIT } from '@/features/pricing/constants'
import { parseTags } from '@/features/pricing/lib/filters'
import { getModelDisplayName } from '@/features/pricing/lib/model-display-name'
import {
  formatCatalogTokenCount,
  isTokenBasedModel,
} from '@/features/pricing/lib/model-helpers'
import { formatPrice, formatRequestPrice } from '@/features/pricing/lib/price'
import { getVendorAccent } from '@/features/pricing/lib/vendor-accent'
import type { PricingModel } from '@/features/pricing/types'
import { getLobeIcon } from '@/lib/lobe-icon'

import { useHomeTranslation } from '../use-home-translation'

type HomeModelCardProps = {
  model: PricingModel
  rel?: 'nofollow'
}

export function HomeModelCard(props: HomeModelCardProps) {
  const { t } = useHomeTranslation()
  const model = props.model
  const iconKey = model.icon || model.vendor_icon
  const isDynamic = model.billing_mode === 'tiered_expr' && !!model.billing_expr
  const contextLength = formatCatalogTokenCount(model.context_length)
  const tags = parseTags(model.tags).slice(0, 3)
  const accent = getVendorAccent(model.vendor_name, iconKey)
  const specs: Array<{ label: string; value: string; unit?: string }> = []
  if (isDynamic) {
    specs.push({ label: t('Billing'), value: t('Dynamic Pricing') })
  } else if (isTokenBasedModel(model)) {
    specs.push(
      {
        label: t('Input'),
        value: formatPrice(model, 'input', DEFAULT_TOKEN_UNIT),
        unit: '/ 1M',
      },
      {
        label: t('Output'),
        value: formatPrice(model, 'output', DEFAULT_TOKEN_UNIT),
        unit: '/ 1M',
      }
    )
  } else {
    specs.push({ label: t('Per request'), value: formatRequestPrice(model) })
  }
  if (contextLength) specs.push({ label: t('Context'), value: contextLength })

  return (
    <li
      style={{ '--card-accent': accent } as CSSProperties}
      className='group/card bg-card relative isolate flex flex-col overflow-hidden rounded-2xl p-5 shadow-[0_0_0_0.5px_var(--border),0_1px_2px_rgb(0_0_0/0.03)] transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-[0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_55%,transparent),0_14px_34px_-16px_color-mix(in_oklab,var(--card-accent)_55%,transparent)] motion-reduce:hover:translate-y-0'
    >
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-[radial-gradient(75%_100%_at_0%_0%,color-mix(in_oklab,var(--card-accent)_22%,transparent),transparent_72%)] opacity-80 transition-opacity duration-300 group-hover/card:opacity-100'
      />
      <div className='flex items-center gap-3'>
        <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--card-accent)_14%,var(--card))] shadow-[inset_0_0_0_0.5px_color-mix(in_oklab,var(--card-accent)_30%,transparent)]'>
          {iconKey ? (
            getLobeIcon(iconKey, 22)
          ) : (
            <span className='text-muted-foreground text-sm font-bold'>
              {model.model_name.charAt(0).toUpperCase()}
            </span>
          )}
        </span>
        <div className='min-w-0'>
          <h3 className='truncate text-[15px] leading-6 font-semibold tracking-[-0.01em]'>
            <Link
              to='/pricing/$modelId'
              params={{ modelId: model.model_name }}
              rel={props.rel}
              className='focus-visible:ring-ring/40 rounded-sm after:absolute after:inset-0 after:rounded-2xl focus-visible:ring-2 focus-visible:outline-none'
            >
              {getModelDisplayName(model.model_name)}
            </Link>
          </h3>
          <p className='text-muted-foreground truncate text-xs'>
            {model.vendor_name || t('Model')}
          </p>
        </div>
      </div>

      {model.description ? (
        <p className='text-muted-foreground mt-3 line-clamp-2 text-[13px] leading-5'>
          {model.description}
        </p>
      ) : null}

      <dl className='mt-4 flex flex-wrap items-end gap-x-6 gap-y-2'>
        {specs.map((spec) => (
          <div key={spec.label} className='min-w-0'>
            <dt className='text-muted-foreground truncate text-[11.5px]'>
              {spec.label}
            </dt>
            <dd className='flex items-baseline gap-1 truncate font-mono text-xl leading-7 font-semibold tracking-[-0.02em] tabular-nums'>
              <span>{spec.value}</span>
              {spec.unit ? (
                <span className='text-muted-foreground/70 font-sans text-xs font-normal'>
                  {spec.unit}
                </span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>

      {tags.length > 0 ? (
        <ul className='mt-auto flex flex-wrap gap-1.5 pt-4'>
          {tags.map((tag) => (
            <li
              key={tag}
              className='text-muted-foreground inline-flex h-6 items-center rounded-md px-2 text-[11.5px] shadow-[inset_0_0_0_0.5px_var(--border)]'
            >
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  )
}
