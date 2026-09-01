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

test('keeps public chart modules behind data-driven lazy boundaries', () => {
  const pricingSource = readFileSync(
    new URL('./pricing/index.tsx', import.meta.url),
    'utf8'
  )
  const rankingsSource = readFileSync(
    new URL('./rankings/index.tsx', import.meta.url),
    'utf8'
  )
  const modelsSectionSource = readFileSync(
    new URL('./rankings/components/models-section.tsx', import.meta.url),
    'utf8'
  )
  const marketShareSource = readFileSync(
    new URL('./rankings/components/market-share-section.tsx', import.meta.url),
    'utf8'
  )

  assert.match(
    pricingSource,
    /lazy\(\(\) =>\s*import\('\.\/components\/model-details'\)/
  )
  assert.doesNotMatch(pricingSource, /from '\.\/components'/)
  assert.match(
    rankingsSource,
    /lazy\(\(\) =>\s*import\('\.\/components\/rankings-snapshot-sections'\)/
  )
  assert.doesNotMatch(rankingsSource, /from '\.\/components'/)
  assert.doesNotMatch(modelsSectionSource, /@visactor/)
  assert.doesNotMatch(marketShareSource, /@visactor/)
  assert.match(modelsSectionSource, /from '\.\/stacked-history-chart'/)
  assert.match(marketShareSource, /from '\.\/stacked-history-chart'/)
})
