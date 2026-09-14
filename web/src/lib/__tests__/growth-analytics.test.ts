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
import { describe, it } from 'node:test'

import {
  analyticsPath,
  analyticsSource,
  createPageViewTracker,
} from '../growth-analytics'

describe('anonymous analytics dimensions', () => {
  it('canonicalizes model paths and excludes private routes', () => {
    assert.equal(
      analyticsPath('/pricing/vendor/private-model'),
      '/pricing/model'
    )
    assert.equal(analyticsPath('/profile'), null)
    assert.equal(analyticsPath('/logs'), null)
    assert.equal(analyticsPath('/pricing/'), '/pricing')
    assert.equal(analyticsPath('/unknown-user-content'), null)
  })
  it('never forwards arbitrary UTM contents', () => {
    assert.equal(analyticsSource('?utm_source=person@example.com'), 'other')
    assert.equal(
      analyticsSource('?utm_source=Google&utm_campaign=secret'),
      'google'
    )
    assert.equal(analyticsSource('?key=secret'), 'unattributed')
  })
})

it('counts navigation but not filter, anchor or revalidation updates', () => {
  const recorded: string[] = []
  const visit = createPageViewTracker((name) => {
    recorded.push(name)
  })
  visit('/pricing')
  visit('/pricing') // A filter or anchor updates the route, not the pathname.
  visit('/pricing/')
  assert.equal(recorded.length, 1)
  visit('/docs')
  visit('/pricing') // Back navigation is another visit.
  assert.deepEqual(recorded, ['page_view', 'page_view', 'page_view'])
})
