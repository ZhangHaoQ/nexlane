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

const legalDocumentSource = readFileSync(
  new URL('./legal-document.tsx', import.meta.url),
  'utf8'
)

test('preserves matching server legal metadata while content hydrates', () => {
  assert.match(legalDocumentSource, /documentSeoNeedsClientUpdate/)
  assert.match(
    legalDocumentSource,
    /isLoading\s*&&\s*!documentSeoNeedsClientUpdate\(pathname, brand\)/
  )
})

test('still resolves legal indexing after content finishes loading', () => {
  assert.match(
    legalDocumentSource,
    /resolveLegalSeoMetadata\(pathname, hasInlineContent, brand\)/
  )
  assert.match(
    legalDocumentSource,
    /\[hasInlineContent, isLoading, pathname, systemName\]/
  )
})

test('owns page structured data only after inline content is verified', () => {
  assert.match(legalDocumentSource, /createLegalStructuredData/)
  assert.match(legalDocumentSource, /hasInlineContent\s*\?\s*\(/)
  assert.match(
    legalDocumentSource,
    /querySelector\('#nexlane-page-structured-data'\)\?\.remove\(\)/
  )
})
