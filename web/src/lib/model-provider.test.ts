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

import { getModelProvider } from './model-provider'

test('vendor icons follow the model name, not a substring inside it', () => {
  const cases: [string, string | undefined][] = [
    ['o1-mini', 'OpenAI'],
    ['openai/o3', 'OpenAI'],
    ['kling-image-o1', 'Kling'],
    ['hidream-image-o1-1.5', undefined],
    ['hy4-flash', 'Tencent'],
    ['hy-image-v3.5-preview', 'Tencent'],
    ['vidu-video-q3', 'Vidu'],
    ['seedream-image-v5.5', 'Doubao'],
  ]
  for (const [model, label] of cases) {
    assert.equal(getModelProvider(model)?.label, label, model)
  }
})
