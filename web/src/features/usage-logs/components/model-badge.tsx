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
import { Route } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { StatusBadge } from '@/components/status-badge'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { ModelIcon } from '@/components/model-icon'
import { getModelDisplayName } from '@/lib/model-display-name'
import { cn } from '@/lib/utils'

interface ModelBadgeProps {
  modelName: string
  actualModel?: string
  className?: string
}

function ModelBadgeContent(props: ModelBadgeProps) {
  return (
    <StatusBadge
      copyText={props.modelName}
      size='sm'
      showDot={false}
      className={cn(
        'border-border/60 bg-muted/30 h-6 max-w-none gap-1.5 rounded-md border px-2 [font-family:var(--font-body)]',
        'text-foreground',
        props.className
      )}
    >
      <span className='flex max-w-none items-center gap-1.5'>
        <ModelIcon model={props.modelName} size={16} />
        <span className='whitespace-nowrap' title={props.modelName}>
          {getModelDisplayName(props.modelName)}
        </span>
      </span>
    </StatusBadge>
  )
}

export function ModelBadge(props: ModelBadgeProps) {
  const { t } = useTranslation()

  if (!props.actualModel) {
    return <ModelBadgeContent {...props} />
  }

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button type='button' className='inline-flex items-center gap-1' />
        }
      >
        <ModelBadgeContent {...props} />
        <Route className='text-muted-foreground size-3 shrink-0' />
      </PopoverTrigger>
      <PopoverContent className='w-72'>
        <div className='space-y-2'>
          <div className='flex items-start justify-between gap-3'>
            <span className='text-muted-foreground text-xs'>
              {t('Request Model:')}
            </span>
            <span
              className='flex min-w-0 items-center gap-1.5 text-xs font-medium'
              title={props.modelName}
            >
              <ModelIcon model={props.modelName} size={14} />
              <span className='truncate'>
                {getModelDisplayName(props.modelName)}
              </span>
            </span>
          </div>
          <div className='flex items-start justify-between gap-3'>
            <span className='text-muted-foreground text-xs'>
              {t('Actual Model:')}
            </span>
            <span
              className='flex min-w-0 items-center gap-1.5 text-xs font-medium'
              title={props.actualModel}
            >
              <ModelIcon model={props.actualModel} size={14} />
              <span className='truncate'>
                {getModelDisplayName(props.actualModel)}
              </span>
            </span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
