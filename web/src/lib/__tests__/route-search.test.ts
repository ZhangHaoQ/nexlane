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

import z from 'zod'

import {
  catchInvalid,
  createSearchValidator,
  optionalBoolean,
  optionalEnum,
  optionalEnumArray,
  optionalNumber,
  optionalString,
  optionalStringArray,
} from '../route-search'

describe('lightweight route search validation', () => {
  const validateSearch = createSearchValidator({
    page: catchInvalid(optionalNumber, 1),
    pageSize: catchInvalid(optionalNumber, undefined),
    filter: catchInvalid(optionalString, ''),
    status: catchInvalid(optionalStringArray(), []),
    mode: catchInvalid(optionalEnum(['card', 'table']), undefined),
    roles: catchInvalid(optionalEnumArray(['1', '10', '100']), []),
    enabled: optionalBoolean,
  })

  const zodSearch = z.object({
    page: z.number().optional().catch(1),
    pageSize: z.number().optional().catch(undefined),
    filter: z.string().optional().catch(''),
    status: z.array(z.string()).optional().catch([]),
    mode: z.enum(['card', 'table']).optional().catch(undefined),
    roles: z
      .array(z.enum(['1', '10', '100']))
      .optional()
      .catch([]),
    enabled: z.boolean().optional(),
  })

  test('matches the previous Zod output for valid, missing, and recovered values', () => {
    const cases: Record<string, unknown>[] = [
      {},
      {
        page: 2,
        pageSize: 50,
        filter: 'deepseek',
        status: ['enabled'],
        mode: 'card',
        roles: ['1', '100'],
        enabled: true,
      },
      {
        page: 'invalid',
        pageSize: null,
        filter: 42,
        status: 'enabled',
        mode: 'grid',
        roles: ['1', 'invalid'],
        unknown: 'removed',
      },
      { page: Number.NaN, pageSize: Number.POSITIVE_INFINITY },
    ]

    for (const search of cases) {
      assert.deepEqual(validateSearch(search), zodSearch.parse(search))
    }
  })

  test('keeps strict invalid fields as validation errors', () => {
    assert.throws(() => validateSearch({ enabled: 'true' }))
    assert.throws(() => zodSearch.parse({ enabled: 'true' }))
  })

  test('matches usage-log scalar and empty-value preprocessing', () => {
    const values = ['0', '1', '2', '3', '4', '5', '6', '7'] as const
    const validateLogSearch = createSearchValidator({
      type: catchInvalid(
        optionalEnumArray(values, {
          acceptSingle: true,
          emptyStringAsUndefined: true,
          nullAsUndefined: true,
        }),
        []
      ),
    })
    const zodType = z
      .preprocess((value) => {
        if (value == null || value === '') return undefined
        return Array.isArray(value) ? value : [value]
      }, z.array(z.enum(values)).optional())
      .catch([])
    const zodLogSearch = z.object({ type: zodType.optional() })

    for (const type of [undefined, null, '', '2', ['2', '4'], 'invalid']) {
      const search = type === undefined ? {} : { type }
      assert.deepEqual(validateLogSearch(search), zodLogSearch.parse(search))
    }
  })
})
