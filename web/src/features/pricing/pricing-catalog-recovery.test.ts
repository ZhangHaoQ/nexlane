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
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const pricingSource = readFileSync(
  new URL('./index.tsx', import.meta.url),
  'utf8'
)
const modelDetailsSource = readFileSync(
  new URL('./components/model-details.tsx', import.meta.url),
  'utf8'
)
const pricingUnavailableSource = readFileSync(
  new URL('./components/pricing-unavailable.tsx', import.meta.url),
  'utf8'
)
const interfaceLanguages = [
  'en',
  'zh',
  'zh-TW',
  'fr',
  'ru',
  'ja',
  'vi',
] as const

test('keeps pricing catalog failures visible for the full retry lifecycle', () => {
  assert.match(pricingSource, /useCatalogRetry\(refetch\)/)
  assert.match(pricingSource, /shouldShowCatalogFailure/)
  assert.match(
    pricingSource,
    /isLoading && !showCatalogFailure && \(\s*<CatalogLoadingSkeleton/
  )
  assert.match(pricingSource, /\{showCatalogFailure && \(/)
  assert.match(pricingSource, /!isLoading && !showCatalogFailure/)
  assert.match(pricingSource, /data=\{structuredData\}/)
  assert.match(
    pricingSource,
    /showCatalogFailure\s*\? \[\]\s*: filteredModels\.map/
  )
})

test('shares one accessible catalog retry action across pricing routes', () => {
  assert.match(pricingUnavailableSource, /<CatalogRetryButton/)
  assert.match(modelDetailsSource, /<CatalogRetryButton/)
  assert.doesNotMatch(modelDetailsSource, /<Loader2/)
  assert.doesNotMatch(modelDetailsSource, /Retrying model catalog/)
})

test('gives the model catalog a labeled focus target for in-page navigation', () => {
  assert.match(pricingSource, /<section\s+id='model-catalog'/)
  assert.match(pricingSource, /tabIndex=\{-1\}/)
  assert.match(pricingSource, /aria-labelledby='model-catalog-title'/)
  assert.match(pricingSource, /id='model-catalog-title'/)
  assert.match(pricingSource, /\{t\('Model catalog'\)\}/)
  assert.doesNotMatch(pricingSource, /<div\s+id='model-catalog'/)
})

test('localizes the model catalog heading in every interface language', () => {
  for (const language of interfaceLanguages) {
    const translations = JSON.parse(
      readFileSync(
        new URL(`../../i18n/locales/${language}.json`, import.meta.url),
        'utf8'
      )
    ).translation as Record<string, string>

    assert.ok(
      translations['Model catalog']?.trim(),
      `${language} is missing the model catalog heading`
    )
  }
})
