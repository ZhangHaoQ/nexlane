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

const modelCardSource = readFileSync(
  new URL('./model-card.tsx', import.meta.url),
  'utf8'
)
const pricingColumnsSource = readFileSync(
  new URL('./pricing-columns.tsx', import.meta.url),
  'utf8'
)
const modelComparisonSource = readFileSync(
  new URL('./model-comparison-links.tsx', import.meta.url),
  'utf8'
)
const modelDetailsSource = readFileSync(
  new URL('./model-details.tsx', import.meta.url),
  'utf8'
)
const terminalStateSource = readFileSync(
  new URL('./model-details-terminal-state.tsx', import.meta.url),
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

test('keeps model detail pages linked from both pricing catalog views', () => {
  assert.match(modelCardSource, /to='\/pricing\/\$modelId'/)
  assert.match(pricingColumnsSource, /to='\/pricing\/\$modelId'/)
  assert.match(pricingColumnsSource, /event\.stopPropagation\(\)/)
})

test('links model detail pages to factual comparison candidates', () => {
  assert.match(modelComparisonSource, /selectModelComparisonCandidates/)
  assert.match(modelComparisonSource, /to='\/pricing\/\$modelId'/)
  assert.match(
    modelComparisonSource,
    /params=\{\{ modelId: model\.model_name \}\}/
  )
  assert.doesNotMatch(modelComparisonSource, /onClick=/)
})

test('shows a native visible breadcrumb that matches the detail Schema', () => {
  assert.match(modelDetailsSource, /function ModelDetailBreadcrumb/)
  assert.match(modelDetailsSource, /aria-label=\{t\('Breadcrumb'\)\}/)
  assert.match(modelDetailsSource, /aria-current='page'/)
  assert.match(
    modelDetailsSource,
    /breadcrumb=\{<ModelDetailBreadcrumb modelName=\{modelId\} \/>\}/
  )
  assert.match(modelDetailsSource, /to='\/'/)
  assert.match(modelDetailsSource, /to='\/pricing'/)
  assert.doesNotMatch(modelDetailsSource, /const handleBack/)
  assert.doesNotMatch(modelDetailsSource, /onClick=\{handleBack\}/)
})

test('keeps terminal model states connected to their parent catalog', () => {
  const modelDetailsRuntime = modelDetailsSource.slice(
    modelDetailsSource.indexOf('export function ModelDetails()')
  )

  assert.match(modelDetailsSource, /resolveModelTerminalSeoMetadata/)
  assert.match(
    modelDetailsSource,
    /resolveModelTerminalSeoMetadata\('catalog-error'/
  )
  assert.match(
    modelDetailsSource,
    /resolveModelTerminalSeoMetadata\('not-found'/
  )
  assert.match(terminalStateSource, /\{props\.breadcrumb\}/)
  assert.equal(
    modelDetailsRuntime.match(
      /breadcrumb=\{<ModelDetailBreadcrumb modelName=\{modelId\} \/>\}/g
    )?.length,
    3
  )
  assert.equal(
    modelDetailsRuntime.match(/<ModelDetailsTerminalState/g)?.length,
    2
  )
  assert.equal(
    modelDetailsRuntime.match(/\{t\('Back to Models'\)\}/g)?.length,
    2
  )
})

test('keeps parent destinations as links without claiming the current page', () => {
  const modelDetailsRuntime = modelDetailsSource.slice(
    modelDetailsSource.indexOf('export function ModelDetails()')
  )

  assert.match(modelDetailsSource, /import \{ buttonVariants \}/)
  assert.equal(
    modelDetailsSource.match(/activeOptions=\{\{ exact: true \}\}/g)?.length,
    4
  )
  assert.doesNotMatch(modelDetailsRuntime, /render=\{<Link to='\/pricing'/)
  assert.equal(
    modelDetailsRuntime.match(/buttonVariants\(\{ variant: 'outline' \}\)/g)
      ?.length,
    2
  )
})

test('announces catalog failures and exposes retry progress', () => {
  assert.match(modelDetailsSource, /useCatalogRetry\(refetch\)/)
  assert.match(modelDetailsSource, /<CatalogRetryButton/)
  assert.match(modelDetailsSource, /if \(isLoading && !showCatalogFailure\) \{/)
  assert.match(
    modelDetailsSource,
    /<ModelDetailsTerminalState[\s\S]*announce[\s\S]*title=\{t\('Model catalog temporarily unavailable'\)\}/
  )
})

test('localizes retry progress in every interface language', () => {
  for (const language of interfaceLanguages) {
    const translations = JSON.parse(
      readFileSync(
        new URL(`../../../i18n/locales/${language}.json`, import.meta.url),
        'utf8'
      )
    ).translation as Record<string, string>

    assert.ok(
      translations['Retrying model catalog...']?.trim(),
      `${language} is missing retry progress copy`
    )
  }
})
