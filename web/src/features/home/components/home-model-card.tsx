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

import { DEFAULT_TOKEN_UNIT } from '@/features/pricing/constants'
import { parseTags } from '@/features/pricing/lib/filters'
import {
  formatCatalogTokenCount,
  isTokenBasedModel,
} from '@/features/pricing/lib/model-helpers'
import { formatPrice, formatRequestPrice } from '@/features/pricing/lib/price'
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
  const chips = [
    ...(model.supported_endpoint_types ?? []).slice(0, 2),
    ...parseTags(model.tags).slice(0, 2),
  ]
  const specs: Array<{ label: string; value: string }> = []
  if (isDynamic) {
    specs.push({ label: t('Billing'), value: t('Dynamic Pricing') })
  } else if (isTokenBasedModel(model)) {
    specs.push(
      {
        label: t('Input / 1M'),
        value: formatPrice(model, 'input', DEFAULT_TOKEN_UNIT),
      },
      {
        label: t('Output / 1M'),
        value: formatPrice(model, 'output', DEFAULT_TOKEN_UNIT),
      }
    )
  } else {
    specs.push({ label: t('Per request'), value: formatRequestPrice(model) })
  }
  if (contextLength) specs.push({ label: t('Context'), value: contextLength })

  return (
    <li className='group bg-card hover:border-primary/40 relative flex flex-col rounded-xl border p-4 transition-all hover:shadow-md'>
      <div className='flex items-start gap-3'>
        <span className='bg-muted/50 flex size-9 shrink-0 items-center justify-center rounded-lg'>
          {iconKey ? (
            getLobeIcon(iconKey, 22)
          ) : (
            <span className='text-muted-foreground text-sm font-bold'>
              {model.model_name.charAt(0).toUpperCase()}
            </span>
          )}
        </span>
        <div className='min-w-0'>
          <p className='text-muted-foreground truncate text-xs'>
            {model.vendor_name || t('Model')}
          </p>
          <h3 className='truncate font-mono text-sm font-semibold'>
            <Link
              to='/pricing/$modelId'
              params={{ modelId: model.model_name }}
              rel={props.rel}
              className='hover:text-primary focus-visible:ring-ring/40 rounded-sm after:absolute after:inset-0 after:rounded-xl focus-visible:ring-2 focus-visible:outline-none'
            >
              {model.model_name}
            </Link>
          </h3>
        </div>
      </div>

      {model.description ? (
        <p className='text-muted-foreground mt-3 line-clamp-2 text-sm leading-6'>
          {model.description}
        </p>
      ) : null}

      <dl className='mt-4 grid grid-cols-3 gap-2 border-t pt-3'>
        {specs.map((spec) => (
          <div key={spec.label} className='min-w-0'>
            <dt className='text-muted-foreground truncate text-[11px]'>
              {spec.label}
            </dt>
            <dd className='truncate font-mono text-[13px] font-semibold tabular-nums'>
              {spec.value}
            </dd>
          </div>
        ))}
      </dl>

      {chips.length > 0 ? (
        <ul className='mt-auto flex flex-wrap gap-1.5 pt-3'>
          {chips.map((chip) => (
            <li
              key={chip}
              className='bg-muted/50 text-muted-foreground rounded-md px-1.5 py-0.5 font-mono text-[11px]'
            >
              {chip}
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  )
}
