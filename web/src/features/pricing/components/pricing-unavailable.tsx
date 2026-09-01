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
import { CircleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { CatalogRetryButton } from './catalog-retry-button'

export function PricingUnavailable(props: {
  isRetrying: boolean
  onRetry: () => void
}) {
  const { t } = useTranslation()

  return (
    <div className='border-border/60 bg-card flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center'>
      <div
        role='alert'
        aria-atomic='true'
        className='flex flex-col items-center'
      >
        <CircleAlert
          aria-hidden='true'
          className='bg-muted text-muted-foreground size-11 rounded-xl p-3'
        />
        <h2 className='mt-5 text-base font-semibold'>
          {t('Model catalog temporarily unavailable')}
        </h2>
        <p className='text-muted-foreground mt-2 max-w-md text-sm leading-6'>
          {t(
            'Pricing data could not be loaded. Try again before choosing a model or estimating cost.'
          )}
        </p>
      </div>
      <CatalogRetryButton
        variant='outline'
        className='mt-5 h-11 min-w-36'
        isRetrying={props.isRetrying}
        onRetry={props.onRetry}
      />
    </div>
  )
}
