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
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { PUBLIC_PRODUCT_SCENARIOS } from '@/lib/public-product-scenarios'
import { cn } from '@/lib/utils'

type PublicProductGuideLinksProps = {
  labelledBy: string
  className?: string
}

export function PublicProductGuideLinks(props: PublicProductGuideLinksProps) {
  const { t } = useTranslation()

  return (
    <nav
      aria-labelledby={props.labelledBy}
      className={cn(
        'border-border/60 divide-border/60 divide-y border-y',
        props.className
      )}
    >
      {PUBLIC_PRODUCT_SCENARIOS.map((scenario) => (
        <Link
          key={scenario.href}
          to={scenario.href}
          className='group focus-visible:ring-ring/40 grid min-h-24 grid-cols-[1fr_auto] items-center gap-6 rounded-sm py-5 focus-visible:ring-2 focus-visible:outline-none'
        >
          <span>
            <span className='block text-base font-semibold'>
              {t(scenario.linkLabel)}
            </span>{' '}
            <span className='text-muted-foreground mt-1 block max-w-2xl text-sm leading-6'>
              {t(scenario.description)}
            </span>
          </span>
          <ArrowRight
            aria-hidden='true'
            className='text-muted-foreground size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none'
          />
        </Link>
      ))}
    </nav>
  )
}
