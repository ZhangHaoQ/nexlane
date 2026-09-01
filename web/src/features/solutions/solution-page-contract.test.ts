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
import { test } from 'node:test'

import { isEnglishMarketingPath } from '@/lib/seo-routes'

const solutionSource = readFileSync(new URL('./index.tsx', import.meta.url), {
  encoding: 'utf8',
})
const docsSource = readFileSync(new URL('../docs/index.tsx', import.meta.url), {
  encoding: 'utf8',
})

test('keeps English-only marketing pages semantically English', () => {
  for (const path of [
    '/docs',
    '/roleplay-ai-api',
    '/character-chat-api',
    '/ai-companion-api',
  ]) {
    assert.equal(isEnglishMarketingPath(path), true)
  }
  for (const source of [solutionSource, docsSource]) {
    assert.match(
      source,
      /headerProps=\{\{ showLanguageSwitcher: false, translationLanguage: 'en' \}\}/
    )
  }
})

test('does not wrap dialogue samples in a second pair of quotation marks', () => {
  assert.match(solutionSource, />\{props\.config\.sampleReply\}<\/p>/)
  assert.doesNotMatch(solutionSource, /“\{props\.config\.sampleReply\}”/)
})

test('keeps solution navigation links paired with focusable headings', () => {
  const navigationTargets = [
    ...solutionSource.matchAll(/href:\s*'#([^']+)'/g),
  ].map((match) => match[1])
  const headingTargets = [
    ...solutionSource.matchAll(/<h2\s+id='([^']+)'\s+tabIndex=\{-1\}/g),
  ].map((match) => match[1])

  assert.deepEqual(navigationTargets, [
    'quality-signals',
    'request-pattern',
    'evaluation-plan',
    'solution-faq',
  ])
  assert.deepEqual(headingTargets, navigationTargets)
  assert.match(solutionSource, /aria-label='Solution guide sections'/)
  assert.match(solutionSource, /SOLUTION_SECTIONS\.map/)
  assert.match(solutionSource, /overflow-x-auto/)
  assert.match(solutionSource, /scroll-mt-24/)
})
