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

import { parseTags } from '../lib/filters'
import { formatCatalogTokenCount } from '../lib/model-helpers'
import type { ModelCapability, PricingModel } from '../types'
import { ModelBillingModeBadge } from './model-billing-mode-badge'
import {
  CAPABILITY_LABEL_KEYS,
  formatCatalogYearMonth,
  formatModalityList,
  normalizeCatalogItems,
} from './model-details-catalog'
import { ModelDetailsContextMeter } from './model-details-context-meter'
import { ModelDetailsSection } from './model-details-section'

function PillList(props: { items: string[]; mono?: boolean }) {
  return (
    <div className='flex min-w-0 flex-wrap gap-1.5'>
      {props.items.map((item) => (
        <span
          key={item}
          className={
            props.mono
              ? 'bg-muted text-muted-foreground rounded-md px-2 py-0.5 font-mono text-xs'
              : 'bg-muted text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium'
          }
        >
          {item}
        </span>
      ))}
    </div>
  )
}

/**
 * Catalog specification panel: context window, output limit, modalities,
 * capabilities, groups and tags. Every row hides itself when the backend has
 * no value, so sparse catalogs never show placeholder data.
 */
export function ModelDetailsSpecs(props: { model: PricingModel }) {
  const { t } = useTranslation()
  const model = props.model
  const capabilities = normalizeCatalogItems(model.capabilities)
  const inputModalities = normalizeCatalogItems(model.input_modalities)
  const outputModalities = normalizeCatalogItems(model.output_modalities)
  const tags = parseTags(model.tags)
  const contextLength = formatCatalogTokenCount(model.context_length)
  const maxOutput = formatCatalogTokenCount(model.max_output_tokens)
  const knowledgeCutoff = formatCatalogYearMonth(model.knowledge_cutoff)
  const releaseDate = formatCatalogYearMonth(model.release_date)

  const rows: { key: string; label: string; value: React.ReactNode }[] = []
  if (model.vendor_name) {
    rows.push({
      key: 'provider',
      label: t('Provider'),
      value: model.vendor_name,
    })
  }
  rows.push({
    key: 'type',
    label: t('Type'),
    value: <ModelBillingModeBadge model={model} />,
  })
  if (contextLength) {
    rows.push({ key: 'context', label: t('Context'), value: contextLength })
  }
  if (maxOutput) {
    rows.push({ key: 'max-output', label: t('Max output'), value: maxOutput })
  }
  if (inputModalities.length > 0) {
    rows.push({
      key: 'input',
      label: t('Input'),
      value: formatModalityList(inputModalities, t),
    })
  }
  if (outputModalities.length > 0) {
    rows.push({
      key: 'output',
      label: t('Output'),
      value: formatModalityList(outputModalities, t),
    })
  }
  if (knowledgeCutoff) {
    rows.push({
      key: 'knowledge',
      label: t('Knowledge cutoff'),
      value: knowledgeCutoff,
    })
  }
  if (releaseDate) {
    rows.push({ key: 'release', label: t('Released'), value: releaseDate })
  }
  if (model.parameter_count) {
    rows.push({
      key: 'parameters',
      label: t('Parameters'),
      value: model.parameter_count,
    })
  }
  if (capabilities.length > 0) {
    rows.push({
      key: 'capabilities',
      label: t('Capabilities'),
      value: (
        <PillList
          items={capabilities.map((capability) =>
            t(
              CAPABILITY_LABEL_KEYS[capability as ModelCapability] ?? capability
            )
          )}
        />
      ),
    })
  }
  if (tags.length > 0) {
    rows.push({
      key: 'tags',
      label: t('Tags'),
      value: <PillList items={tags} />,
    })
  }

  return (
    <ModelDetailsSection
      id='model-specs'
      title={t('Specifications')}
      bodyClassName='p-0 sm:p-0'
    >
      <ModelDetailsContextMeter
        contextLength={model.context_length}
        maxOutputTokens={model.max_output_tokens}
      />
      <dl className='divide-y'>
        {rows.map((row) => (
          <div
            key={row.key}
            className='grid grid-cols-[minmax(7rem,10rem)_minmax(0,1fr)] items-center gap-3 px-4 py-2.5 text-sm sm:px-5'
          >
            <dt className='text-muted-foreground text-xs'>{row.label}</dt>
            <dd className='text-foreground min-w-0 font-medium tabular-nums'>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </ModelDetailsSection>
  )
}
