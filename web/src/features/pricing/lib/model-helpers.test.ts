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
import { describe, test } from 'node:test'

import type { PricingModel } from '../types'
import {
  formatCatalogTokenCount,
  selectModelComparisonCandidates,
} from './model-helpers'

function createModel(
  modelName: string,
  overrides: Partial<PricingModel> = {}
): PricingModel {
  return {
    id: 1,
    model_name: modelName,
    quota_type: 0,
    model_ratio: 1,
    completion_ratio: 1,
    enable_groups: ['default'],
    ...overrides,
  }
}

describe('formatCatalogTokenCount', () => {
  test('formats catalog context windows without overstating precision', () => {
    assert.equal(formatCatalogTokenCount(200_000), '200K')
    assert.equal(formatCatalogTokenCount(1_500_000), '1.5M')
    assert.equal(formatCatalogTokenCount(512), '512')
  })

  test('keeps unknown and invalid limits absent', () => {
    assert.equal(formatCatalogTokenCount(), null)
    assert.equal(formatCatalogTokenCount(0), null)
    assert.equal(formatCatalogTokenCount(Number.NaN), null)
    assert.equal(formatCatalogTokenCount(Number.POSITIVE_INFINITY), null)
  })
})

describe('selectModelComparisonCandidates', () => {
  test('prioritizes factual catalog overlap and excludes the current model', () => {
    const current = createModel('vendor/current', {
      vendor_id: 10,
      vendor_name: 'Vendor A',
      context_length: 128_000,
      capabilities: ['vision', 'streaming'],
      supported_endpoint_types: ['openai-response'],
    })
    const models = [
      current,
      createModel('other/no-overlap', { vendor_id: 30 }),
      createModel('vendor/same-provider', {
        vendor_id: 10,
        vendor_name: 'Vendor A',
        context_length: 64_000,
      }),
      createModel('other/shared-signals', {
        vendor_id: 20,
        capabilities: ['vision', 'streaming'],
        supported_endpoint_types: ['openai-response'],
        context_length: 128_000,
      }),
    ]

    assert.deepEqual(
      selectModelComparisonCandidates(current, models).map(
        (model) => model.model_name
      ),
      ['vendor/same-provider', 'other/shared-signals', 'other/no-overlap']
    )
  })

  test('deduplicates names, applies the limit, and stays deterministic', () => {
    const current = createModel('current')
    const models = [
      current,
      createModel('zeta'),
      createModel('alpha'),
      createModel('alpha', { id: 9 }),
      createModel('beta'),
    ]

    assert.deepEqual(
      selectModelComparisonCandidates(current, models, 2).map(
        (model) => model.model_name
      ),
      ['alpha', 'beta']
    )
    assert.deepEqual(selectModelComparisonCandidates(current, models, 0), [])
  })
})
