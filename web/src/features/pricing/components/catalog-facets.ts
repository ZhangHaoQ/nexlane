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
import type { TFunction } from 'i18next'

import { ENDPOINT_TYPES, FILTER_ALL } from '../constants'
import { isDynamicPricingModel } from '../lib/dynamic-price'
import { isTokenBasedModel } from '../lib/model-helpers'
import type { Modality, PricingModel } from '../types'

// ----------------------------------------------------------------------------
// Catalog facets that the backend does not expose as route search params.
// They narrow the URL-synced result set and stay hidden when the catalog data
// does not carry the underlying field.
// ----------------------------------------------------------------------------

export type CatalogFacets = {
  category: string
  inputModality: string
  minContext: number
  dynamicOnly: boolean
  freeOnly: boolean
}

export const EMPTY_CATALOG_FACETS: CatalogFacets = {
  category: FILTER_ALL,
  inputModality: FILTER_ALL,
  minContext: 0,
  dynamicOnly: false,
  freeOnly: false,
}

export const CONTEXT_PRESETS = [
  { value: 8_000, label: '8K+' },
  { value: 32_000, label: '32K+' },
  { value: 128_000, label: '128K+' },
  { value: 1_000_000, label: '1M+' },
] as const

export type CatalogCategory =
  | 'text'
  | 'image'
  | 'audio'
  | 'video'
  | 'embedding'
  | 'rerank'

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  'text',
  'image',
  'audio',
  'video',
  'embedding',
  'rerank',
]

const CATEGORY_ENDPOINTS: Record<CatalogCategory, string[]> = {
  text: [
    ENDPOINT_TYPES.OPENAI,
    ENDPOINT_TYPES.OPENAI_RESPONSE,
    ENDPOINT_TYPES.ANTHROPIC,
    ENDPOINT_TYPES.GEMINI,
  ],
  image: [ENDPOINT_TYPES.IMAGE_GENERATION],
  audio: [],
  video: [ENDPOINT_TYPES.OPENAI_VIDEO],
  embedding: [ENDPOINT_TYPES.EMBEDDINGS],
  rerank: [ENDPOINT_TYPES.JINA_RERANK],
}

/** Output modality that also places a model in a category. */
const CATEGORY_OUTPUT: Partial<Record<CatalogCategory, Modality>> = {
  image: 'image',
  audio: 'audio',
  video: 'video',
}

/**
 * A model belongs to every category its endpoints or output modalities
 * serve, so a multimodal model can appear under several tabs.
 */
export function isInCatalogCategory(
  model: PricingModel,
  category: CatalogCategory
): boolean {
  const endpoints = model.supported_endpoint_types ?? []
  const servedByEndpoint = CATEGORY_ENDPOINTS[category].some((value) =>
    endpoints.includes(value)
  )
  const output = CATEGORY_OUTPUT[category]
  const servedByOutput =
    output != null && (model.output_modalities ?? []).includes(output)
  return servedByEndpoint || servedByOutput
}

export function getCategoryLabel(
  t: TFunction,
  category: CatalogCategory
): string {
  const labels: Record<CatalogCategory, string> = {
    text: t('Text'),
    image: t('Image'),
    audio: t('Audio'),
    video: t('Video'),
    embedding: t('Embedding'),
    rerank: t('Rerank'),
  }
  return labels[category]
}

const MODALITY_ORDER: Modality[] = ['text', 'image', 'audio', 'video', 'file']

export function getModalityLabel(t: TFunction, modality: string): string {
  const labels: Record<string, string> = {
    text: t('Text'),
    image: t('Image'),
    audio: t('Audio'),
    video: t('Video'),
    file: t('File'),
  }
  return labels[modality] ?? modality
}

/** Protocol names stay in Latin; only generic capability words translate. */
export function getEndpointProtocolLabel(t: TFunction, value: string): string {
  const labels: Record<string, string> = {
    [ENDPOINT_TYPES.OPENAI]: 'OpenAI Chat',
    [ENDPOINT_TYPES.OPENAI_RESPONSE]: 'OpenAI Responses',
    [ENDPOINT_TYPES.ANTHROPIC]: 'Anthropic Messages',
    [ENDPOINT_TYPES.GEMINI]: 'Gemini',
    [ENDPOINT_TYPES.JINA_RERANK]: 'Rerank',
    [ENDPOINT_TYPES.IMAGE_GENERATION]: t('Image generation'),
    [ENDPOINT_TYPES.EMBEDDINGS]: t('Embeddings'),
    [ENDPOINT_TYPES.OPENAI_VIDEO]: t('Video'),
  }
  return labels[value] ?? value
}

export function isFreeModel(model: PricingModel): boolean {
  if (isDynamicPricingModel(model)) return false
  if (isTokenBasedModel(model)) return model.model_ratio === 0
  return (model.model_price ?? 0) === 0
}

export function collectInputModalities(models: PricingModel[]): Modality[] {
  const present = new Set<Modality>()
  for (const model of models) {
    for (const modality of model.input_modalities ?? []) present.add(modality)
  }
  return MODALITY_ORDER.filter((modality) => present.has(modality))
}

export function collectEndpointTypes(models: PricingModel[]): string[] {
  const present = new Set<string>()
  for (const model of models) {
    for (const endpoint of model.supported_endpoint_types ?? []) {
      present.add(endpoint)
    }
  }
  const known = Object.values(ENDPOINT_TYPES).filter(
    (value) => value !== ENDPOINT_TYPES.ALL && present.has(value)
  )
  const unknown = [...present].filter(
    (value) => !(known as string[]).includes(value)
  )
  return [...known, ...unknown.sort()]
}

export function countCatalogFacets(facets: CatalogFacets): number {
  return (
    (facets.category !== FILTER_ALL ? 1 : 0) +
    (facets.inputModality !== FILTER_ALL ? 1 : 0) +
    (facets.minContext > 0 ? 1 : 0) +
    (facets.dynamicOnly ? 1 : 0) +
    (facets.freeOnly ? 1 : 0)
  )
}

export function applyCatalogFacets(
  models: PricingModel[],
  facets: CatalogFacets
): PricingModel[] {
  if (countCatalogFacets(facets) === 0) return models

  return models.filter((model) => {
    if (
      facets.category !== FILTER_ALL &&
      !isInCatalogCategory(model, facets.category as CatalogCategory)
    ) {
      return false
    }
    if (
      facets.inputModality !== FILTER_ALL &&
      !model.input_modalities?.includes(facets.inputModality as Modality)
    ) {
      return false
    }
    if (
      facets.minContext > 0 &&
      (model.context_length ?? 0) < facets.minContext
    ) {
      return false
    }
    if (facets.dynamicOnly && !isDynamicPricingModel(model)) return false
    if (facets.freeOnly && !isFreeModel(model)) return false
    return true
  })
}
