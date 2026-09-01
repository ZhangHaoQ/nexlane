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

import { shouldMountToastHostByDefault } from '../toast-host'

test('keeps passive public pages free of the toast runtime by default', () => {
  const publicPaths = [
    '/',
    '/about',
    '/docs',
    '/pricing',
    '/pricing/example-model',
    '/rankings',
    '/roleplay-ai-api',
    '/character-chat-api',
    '/ai-companion-api',
    '/privacy-policy',
    '/user-agreement',
  ]

  for (const path of publicPaths) {
    assert.equal(shouldMountToastHostByDefault(path), false, path)
  }
})

test('mounts the toast runtime on interactive application routes', () => {
  for (const path of ['/sign-in', '/setup', '/dashboard', '/500']) {
    assert.equal(shouldMountToastHostByDefault(path), true, path)
  }
})
