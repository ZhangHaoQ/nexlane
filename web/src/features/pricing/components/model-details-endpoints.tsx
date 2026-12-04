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
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import {
  StaticDataTable,
  staticDataTableClassNames as tableStyles,
} from '@/components/data-table'

import { getEndpointTypeLabels, type EndpointTypeOption } from '../constants'
import { replaceModelInPath } from '../lib/model-helpers'
import type { PricingModel } from '../types'
import { normalizeCatalogItems } from './model-details-catalog'
import { ModelDetailsSection } from './model-details-section'

/** Protocols the gateway accepts for this model, with method and path. */
export function ModelDetailsEndpoints(props: {
  model: PricingModel
  endpointMap: Record<string, { path?: string; method?: string }>
}) {
  const { t } = useTranslation()
  const endpointLabels = getEndpointTypeLabels(t) as Record<string, string>
  const endpoints = normalizeCatalogItems(
    props.model.supported_endpoint_types
  ).map((type) => {
    const info = props.endpointMap[type] || {}
    const path = info.path?.includes('{model}')
      ? replaceModelInPath(info.path, props.model.model_name || '')
      : info.path || ''
    return {
      type,
      label: endpointLabels[type as EndpointTypeOption] ?? type,
      path,
      method: info.method || 'POST',
    }
  })

  return (
    <ModelDetailsSection
      id='model-endpoints'
      title={t('Endpoints and protocols')}
      description={t('Request formats this model accepts through the gateway.')}
    >
      {endpoints.length === 0 ? (
        <p className='text-muted-foreground rounded-lg border border-dashed px-3 py-4 text-sm'>
          {t('No endpoint information is configured for this model.')}
        </p>
      ) : (
        <StaticDataTable
          className={tableStyles.sectionContainer}
          tableClassName='text-sm'
          headerRowClassName={tableStyles.mutedHeaderRow}
          getRowClassName={() => 'hover:bg-muted/20'}
          data={endpoints}
          getRowKey={(endpoint) => endpoint.type}
          columns={[
            {
              id: 'protocol',
              header: t('Protocol'),
              className: tableStyles.compactHeaderCell,
              cellClassName: 'py-2.5',
              cell: (endpoint) => (
                <span className='flex flex-col'>
                  <span className='font-medium'>{endpoint.label}</span>
                  <span className='text-muted-foreground font-mono text-[11px]'>
                    {endpoint.type}
                  </span>
                </span>
              ),
            },
            {
              id: 'method',
              header: t('Method'),
              className: tableStyles.compactHeaderCell,
              cellClassName: 'py-2.5',
              cell: (endpoint) => (
                <span className='rounded-sm bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300'>
                  {endpoint.method}
                </span>
              ),
            },
            {
              id: 'path',
              header: t('Path'),
              className: tableStyles.compactHeaderCell,
              cellClassName: 'py-2.5',
              cell: (endpoint) =>
                endpoint.path ? (
                  <span className='flex min-w-0 items-center gap-1'>
                    <code className='truncate font-mono text-xs'>
                      {endpoint.path}
                    </code>
                    <CopyButton
                      value={endpoint.path}
                      className='size-6 shrink-0'
                      iconClassName='size-3'
                      tooltip={t('Copy')}
                      successTooltip={t('Copied!')}
                      aria-label={t('Copy')}
                    />
                  </span>
                ) : (
                  <span className='text-muted-foreground/60'>—</span>
                ),
            },
          ]}
        />
      )}
    </ModelDetailsSection>
  )
}
