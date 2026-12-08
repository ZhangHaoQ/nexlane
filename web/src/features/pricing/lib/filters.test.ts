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

import { SORT_OPTIONS } from '../constants'
import { validatePricingSearch } from '../search'
import type { PricingModel } from '../types'
import { sortModels } from './filters'

function model(modelName: string, contextLength?: number): PricingModel {
  return {
    id: modelName.length,
    model_name: modelName,
    quota_type: 0,
    model_ratio: 1,
    completion_ratio: 1,
    enable_groups: [],
    context_length: contextLength,
  }
}

describe('pricing model discovery', () => {
  test('sorts known context windows from largest to smallest', () => {
    const models = [
      model('Unknown beta'),
      model('Long context', 200_000),
      model('Invalid zero', 0),
      model('Standard context', 32_000),
      model('Unknown alpha'),
      model('Invalid number', Number.NaN),
    ]

    const sorted = sortModels(models, SORT_OPTIONS.CONTEXT_HIGH)

    assert.deepEqual(
      sorted.map((item) => item.model_name),
      [
        'Long context',
        'Standard context',
        'Invalid number',
        'Invalid zero',
        'Unknown alpha',
        'Unknown beta',
      ]
    )
  })

  test('lists the newest releases first and undated models last by name', () => {
    const dated = (modelName: string, releaseDate?: string) => ({
      ...model(modelName),
      release_date: releaseDate,
    })
    const models = [
      dated('Undated beta'),
      dated('Older', '2025-03-01'),
      dated('Undated alpha'),
      dated('Newest b', '2026-11-20'),
      dated('Newest a', '2026-11-20'),
      dated('Middle', '2026-01-15'),
    ]

    const sorted = sortModels(models, SORT_OPTIONS.NEWEST)

    assert.deepEqual(
      sorted.map((item) => item.model_name),
      [
        'Newest a',
        'Newest b',
        'Middle',
        'Older',
        'Undated alpha',
        'Undated beta',
      ]
    )
  })

  test('accepts only supported sort values in pricing query strings', () => {
    assert.deepEqual(validatePricingSearch({ sort: 'context-high' }), {
      sort: 'context-high',
    })
    assert.deepEqual(validatePricingSearch({ sort: 'not-a-sort' }), {
      sort: undefined,
    })
    assert.deepEqual(validatePricingSearch({}), {})
  })
})
