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

const readSource = (relativePath: string) =>
  readFileSync(new URL(relativePath, import.meta.url), 'utf8')

const hookSource = readSource('../hooks/use-public-module-link-policy.ts')
const homeSource = readSource('./home/index.tsx')
const heroSource = readSource('./home/components/sections/hero.tsx')
const homeCtaSource = readSource('./home/components/sections/cta.tsx')
const howItWorksSource = readSource(
  './home/components/sections/how-it-works.tsx'
)
const aboutSource = readSource('./about/index.tsx')
const docsSource = readSource('./docs/index.tsx')
const solutionsSource = readSource('./solutions/index.tsx')

test('derives public module link policy from the shared status parser', () => {
  assert.match(hookSource, /getModuleAccessFromStatus/)
  assert.match(hookSource, /getModuleLinkPolicy/)
  assert.match(hookSource, /useStatus\(\)/)
})

test('guards pricing links across public marketing pages', () => {
  assert.match(homeSource, /usePublicModuleLinkPolicy\('pricing'\)/)
  for (const source of [heroSource, homeCtaSource, howItWorksSource]) {
    assert.match(source, /pricingLinkPolicy\.available/)
    assert.match(source, /pricingLinkPolicy\.indexable/)
    assert.match(source, /getPublicAppLinkRel/)
  }

  for (const source of [aboutSource, docsSource, solutionsSource]) {
    assert.match(source, /usePublicModuleLinkPolicy\('pricing'\)/)
    assert.match(source, /pricingLinkPolicy\.available/)
    assert.match(source, /pricingLinkPolicy\.indexable/)
    assert.match(source, /'nofollow'|getPublicAppLinkRel/)
  }
})

test('marks account and console destinations from public marketing pages', () => {
  for (const source of [
    heroSource,
    homeCtaSource,
    docsSource,
    solutionsSource,
  ]) {
    assert.match(source, /getPublicAppLinkRel/)
  }
})

test('keeps homepage conversion links away from third-party client sites', () => {
  assert.doesNotMatch(heroSource, /cherry-ai\.com/)
  assert.doesNotMatch(heroSource, /ccswitch\.io/)
})

test('keeps rankings promotion disabled and preserves a docs fallback on solution pages', () => {
  assert.match(solutionsSource, /PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION/)
  assert.match(solutionsSource, /usePublicModuleLinkPolicy\('rankings'\)/)
  assert.match(solutionsSource, /rankingsLinkPolicy\.available/)
  assert.match(solutionsSource, /rankingsLinkPolicy\.indexable/)
  assert.match(
    solutionsSource,
    /!PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION \|\|\s*!rankingsLinkPolicy\.available/
  )
  assert.match(solutionsSource, /Open API quickstart/)
})
