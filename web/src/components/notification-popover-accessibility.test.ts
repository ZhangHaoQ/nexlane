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
import test from 'node:test'

import { getNotificationAccessibleLabel } from './notification-accessibility'

const notificationSource = readFileSync(
  new URL('./notification-popover.tsx', import.meta.url),
  'utf8'
)
const deferredControlsSource = readFileSync(
  new URL('./deferred-public-controls.tsx', import.meta.url),
  'utf8'
)

test('keeps notification trigger semantics stable while the popover loads', () => {
  const notificationTriggerSource = deferredControlsSource.match(
    /function NotificationTrigger[\s\S]*?\n}\n\nexport function DeferredPublicLanguageSwitcher/
  )?.[0]
  assert.ok(notificationTriggerSource)
  assert.match(notificationTriggerSource, /aria-haspopup='dialog'/)
  assert.match(notificationTriggerSource, /aria-expanded=\{loading\}/)
  assert.match(notificationTriggerSource, /<Bell\s+aria-hidden='true'/)
})

test('announces unread notifications without reading the visual badge twice', () => {
  for (const source of [notificationSource, deferredControlsSource]) {
    assert.match(source, /getNotificationAccessibleLabel/)
    assert.match(
      source,
      /<Badge[\s\S]*?aria-hidden='true'[\s\S]*?>[\s\S]*?unreadCount/
    )
  }
})

test('adds unread copy only when unread notifications exist', () => {
  assert.equal(
    getNotificationAccessibleLabel(
      'Notifications',
      'Unread notifications: 7',
      7
    ),
    'Notifications. Unread notifications: 7'
  )
  assert.equal(
    getNotificationAccessibleLabel(
      'Notifications',
      'Unread notifications: 0',
      0
    ),
    'Notifications'
  )
})

test('connects the notification popover description to its dialog semantics', () => {
  assert.match(notificationSource, /PopoverDescription/)
  assert.match(
    notificationSource,
    /<PopoverDescription className='text-xs'>[\s\S]*?Latest platform updates and notices[\s\S]*?<\/PopoverDescription>/
  )
})

test('uses the popover close control so controlled state and focus stay in sync', () => {
  assert.match(notificationSource, /<PopoverClose/)
  assert.doesNotMatch(
    notificationSource,
    /<Button size='sm' onClick=\{\(\) => onOpenChange\(false\)\}>/
  )
})
