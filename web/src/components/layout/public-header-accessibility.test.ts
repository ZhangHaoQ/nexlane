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

const headerSource = readFileSync(
  new URL('./components/public-header.tsx', import.meta.url),
  'utf8'
)
const footerSource = readFileSync(
  new URL('./components/footer.tsx', import.meta.url),
  'utf8'
)

test('removes the closed mobile navigation from keyboard focus order', () => {
  assert.match(
    headerSource,
    /id=\{MOBILE_NAVIGATION_ID\}[\s\S]*?inert=\{!mobileOpen\}[\s\S]*?aria-hidden=\{!mobileOpen\}/
  )
})

test('keeps brand home links outside route current-page semantics', () => {
  assert.match(headerSource, /<a\s+href=\{homeUrl\}/)
  assert.doesNotMatch(
    headerSource,
    /<a\s+href=\{homeUrl\}[\s\S]*?aria-current=/
  )
  assert.match(
    footerSource,
    /<a href='\/' className='group flex min-h-11 items-center gap-2\.5'/
  )
})

test('keeps the modal close action inside the mobile navigation dialog', () => {
  assert.match(
    headerSource,
    /id=\{MOBILE_NAVIGATION_ID\}[\s\S]*?aria-label=\{translate\('Close navigation menu'\)\}/
  )
  assert.match(headerSource, /<header\s+data-public-header/)
  assert.match(
    headerSource,
    /querySelectorAll<HTMLElement>\(\s*'\[data-public-header\], #main-content, footer'/
  )
  assert.match(headerSource, /window\.requestAnimationFrame/)
})

test('keeps short landscape menus scrollable without moving the close action', () => {
  assert.match(
    headerSource,
    /aria-label=\{translate\('Close navigation menu'\)\}[\s\S]*?<div\s+ref=\{mobileMenuScrollRef\}\s+className='h-full overflow-y-auto overscroll-y-contain'\s*>[\s\S]*?<div className='flex min-h-full flex-col justify-between px-8 pt-20 pb-10'>/
  )
  assert.match(headerSource, /ref=\{mobileMenuScrollRef\}/)
  assert.match(
    headerSource,
    /if \(mobileOpen && mobileMenuScrollRef\.current\) \{[\s\S]*?mobileMenuScrollRef\.current\.scrollTop = 0/
  )
})

test('localizes the mobile navigation close action in every interface language', () => {
  for (const locale of ['en', 'zh', 'zh-TW', 'fr', 'ja', 'ru', 'vi']) {
    const catalog = JSON.parse(
      readFileSync(
        new URL(`../../i18n/locales/${locale}.json`, import.meta.url),
        'utf8'
      )
    ) as { translation?: Record<string, string> }

    assert.ok(catalog.translation?.['Close navigation menu'], locale)
  }
})
