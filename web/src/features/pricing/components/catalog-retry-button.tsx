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
import { Loader2 } from 'lucide-react'
import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

export function CatalogRetryButton(props: {
  className?: string
  isRetrying: boolean
  onRetry: () => void
  variant?: ComponentProps<typeof Button>['variant']
}) {
  const { t } = useTranslation()

  return (
    <Button
      type='button'
      variant={props.variant}
      className={props.className}
      onClick={props.onRetry}
      disabled={props.isRetrying}
      aria-busy={props.isRetrying}
      aria-live='polite'
      aria-atomic='true'
    >
      {props.isRetrying ? (
        <Loader2
          aria-hidden='true'
          className='size-4 animate-spin motion-reduce:animate-none'
        />
      ) : null}
      {props.isRetrying
        ? t('Retrying model catalog...')
        : t('Retry model catalog')}
    </Button>
  )
}
