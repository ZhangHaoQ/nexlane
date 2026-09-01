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
import { describe, test } from 'node:test'

const modelCardSource = readFileSync(
  new URL('./model-card.tsx', import.meta.url),
  'utf8'
)
const modelCardGridSource = readFileSync(
  new URL('./model-card-grid.tsx', import.meta.url),
  'utf8'
)

const accessibilityKeys = [
  'View {{modelName}} details',
  'Copy {{modelName}} model ID',
  'Model results',
  'Model catalog pagination',
]

describe('model catalog card accessibility', () => {
  test('identifies every repeated card action with its model name', () => {
    assert.match(
      modelCardSource,
      /const detailsLabel = t\('View \{\{modelName\}\} details',[\s\S]*?modelName[\s\S]*?\)/
    )
    assert.match(
      modelCardSource,
      /const copyLabel = t\('Copy \{\{modelName\}\} model ID',[\s\S]*?modelName[\s\S]*?\)/
    )
    assert.match(modelCardSource, /aria-label=\{detailsLabel\}/)
    assert.match(modelCardSource, /aria-label=\{copyLabel\}/)
    assert.match(modelCardSource, /title=\{copyLabel\}/)
    assert.match(modelCardSource, /<ChevronRight\s+aria-hidden='true'/)
    assert.match(modelCardSource, /<Copy\s+aria-hidden='true'/)
  })

  test('exposes cards as model results and pagination as announced navigation', () => {
    assert.match(modelCardSource, /return \(\s*<li/)
    assert.match(
      modelCardGridSource,
      /<ul\s+aria-label=\{t\('Model results'\)\}/
    )
    assert.match(
      modelCardGridSource,
      /<nav\s+aria-label=\{t\('Model catalog pagination'\)\}/
    )
    assert.match(
      modelCardGridSource,
      /<p[\s\S]*?aria-live='polite'[\s\S]*?aria-atomic='true'/
    )
    assert.match(
      modelCardGridSource,
      /pagination\.resultSetKey === resultSetKey[\s\S]*?\? Math\.min\(pagination\.page, totalPages\)[\s\S]*?: 1/
    )
    assert.doesNotMatch(modelCardGridSource, /useEffect/)
  })

  test('localizes the catalog interaction labels in every interface language', () => {
    for (const language of ['en', 'zh', 'zh-TW', 'fr', 'ru', 'ja', 'vi']) {
      const locale = JSON.parse(
        readFileSync(
          new URL(`../../../i18n/locales/${language}.json`, import.meta.url),
          'utf8'
        )
      ).translation as Record<string, string>

      for (const key of accessibilityKeys) {
        assert.ok(locale[key]?.trim(), `${language} is missing ${key}`)
      }
    }
  })
})
