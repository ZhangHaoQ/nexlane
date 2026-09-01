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

import { createLazyErrorToast, createLazySuccessToast } from '../lazy-toast'

test('loads the toast module once and forwards every message', async () => {
  let loadCount = 0
  let hostRequestCount = 0
  const messages: string[] = []
  const showErrorToast = createLazyErrorToast(
    async () => {
      loadCount += 1
      return {
        toast: {
          error: (message) => messages.push(message),
          success: () => undefined,
        },
      }
    },
    () => {
      hostRequestCount += 1
    }
  )

  await Promise.all([
    showErrorToast('First error'),
    showErrorToast('Second error'),
  ])

  assert.equal(loadCount, 1)
  assert.equal(hostRequestCount, 2)
  assert.deepEqual(messages, ['First error', 'Second error'])
})

test('retries the module load after a transient failure', async () => {
  let loadCount = 0
  const messages: string[] = []
  const showErrorToast = createLazyErrorToast(async () => {
    loadCount += 1
    if (loadCount === 1) throw new Error('Temporary chunk failure')

    return {
      toast: {
        error: (message) => messages.push(message),
        success: () => undefined,
      },
    }
  })

  await showErrorToast('Missed while offline')
  await showErrorToast('Recovered')

  assert.equal(loadCount, 2)
  assert.deepEqual(messages, ['Recovered'])
})

test('loads and forwards success notifications on demand', async () => {
  let hostRequestCount = 0
  const messages: string[] = []
  const showSuccessToast = createLazySuccessToast(
    async () => ({
      toast: {
        error: () => undefined,
        success: (message) => messages.push(message),
      },
    }),
    () => {
      hostRequestCount += 1
    }
  )

  await showSuccessToast('Copied')

  assert.equal(hostRequestCount, 1)
  assert.deepEqual(messages, ['Copied'])
})
