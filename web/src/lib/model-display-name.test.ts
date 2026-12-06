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
import { test } from 'node:test'

import {
  getModelDisplayName,
  getModelDisplayNames,
} from '@/lib/model-display-name'

test('turns model IDs into reader-friendly names', () => {
  const cases: [string, string][] = [
    ['doubao-seedance-2-0-fast-260128', 'Doubao Seedance 2.0 Fast'],
    ['doubao-seedance-2-5-260628', 'Doubao Seedance 2.5'],
    ['gpt-4o-mini', 'GPT-4o Mini'],
    ['gpt-4o-2024-08-06', 'GPT-4o'],
    ['claude-3-5-sonnet-20241022', 'Claude 3.5 Sonnet'],
    ['claude-sonnet-4-20250514', 'Claude Sonnet 4'],
    ['qwen/qwen3-235b-a22b', 'Qwen3 235B A22B'],
    ['deepseek-r1', 'DeepSeek R1'],
    ['o3-mini', 'o3 Mini'],
    ['glm-4.5', 'GLM 4.5'],
    ['text-embedding-3-large', 'Text Embedding 3 Large'],
  ]
  for (const [id, expected] of cases) {
    assert.equal(getModelDisplayName(id), expected, id)
  }
})

test('getModelDisplayNames keeps raw IDs only where names collide', () => {
  const names = getModelDisplayNames([
    'gpt-4o-2024-05-13',
    'gpt-4o-2024-08-06',
    'doubao-seedance-2-0-fast-260128',
  ])
  assert.equal(names.get('gpt-4o-2024-05-13'), 'gpt-4o-2024-05-13')
  assert.equal(names.get('gpt-4o-2024-08-06'), 'gpt-4o-2024-08-06')
  assert.equal(
    names.get('doubao-seedance-2-0-fast-260128'),
    'Doubao Seedance 2.0 Fast'
  )
})
