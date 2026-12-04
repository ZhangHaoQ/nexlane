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

import {
  DEFAULT_LOGO,
  DEFAULT_SYSTEM_NAME,
  resolveDocsLink,
  resolveLogo,
  resolveSystemName,
} from '../constants'

describe('Nexlane brand normalization', () => {
  test('normalizes the legacy production system name without changing custom brands', () => {
    assert.equal(resolveSystemName(' LakeLM API '), DEFAULT_SYSTEM_NAME)
    assert.equal(resolveSystemName('LakeLM'), DEFAULT_SYSTEM_NAME)
    assert.equal(resolveSystemName('Example API'), 'Example API')
  })

  test('normalizes the legacy production logo without changing custom assets', () => {
    assert.equal(
      resolveLogo(
        'https://pbs.twimg.com/media/HPBd3H0bUAA_upA?format=jpg&name=900x900'
      ),
      DEFAULT_LOGO
    )
    assert.equal(
      resolveLogo('https://cdn.example.com/custom-logo.svg'),
      'https://cdn.example.com/custom-logo.svg'
    )
  })

  test('normalizes the legacy upstream documentation URL without changing custom docs', () => {
    assert.equal(resolveDocsLink('https://docs.newapi.pro'), '/docs')
    assert.equal(
      resolveDocsLink('https://docs.example.com/start'),
      'https://docs.example.com/start'
    )
  })
})
