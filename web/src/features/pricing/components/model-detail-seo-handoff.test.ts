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

const modelDetailsSource = readFileSync(
  new URL('./model-details.tsx', import.meta.url),
  'utf8'
)

test('preserves matching server model metadata while the catalog hydrates', () => {
  assert.match(modelDetailsSource, /documentSeoNeedsClientUpdate/)
  assert.match(
    modelDetailsSource,
    /isLoading\s*&&\s*!documentSeoNeedsClientUpdate\(modelPath, brand\)/
  )
})

test('still applies verified catalog facts after loading', () => {
  assert.match(modelDetailsSource, /resolveModelSeoMetadata\(model\.model_name/)
  assert.match(modelDetailsSource, /providerName: model\.vendor_name/)
  assert.match(modelDetailsSource, /contextLength: model\.context_length/)
})

test('preserves server schema while loading and clears it for terminal empty states', () => {
  assert.match(
    modelDetailsSource,
    /const structuredDataOwner = isLoading \? null : \(/
  )
  assert.match(
    modelDetailsSource,
    /<StructuredData[\s\S]*id='nexlane-page-structured-data'[\s\S]*data=\{structuredData\}/
  )
  assert.equal(modelDetailsSource.match(/\{structuredDataOwner\}/g)?.length, 4)
})
