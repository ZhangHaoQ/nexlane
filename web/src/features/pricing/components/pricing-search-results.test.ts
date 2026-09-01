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

import { createInstance } from 'i18next'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { I18nextProvider } from 'react-i18next'

import { PricingResultSummary } from './pricing-toolbar'
import { SearchBar } from './search-bar'

const searchSource = readFileSync(
  new URL('./search-bar.tsx', import.meta.url),
  'utf8'
)
const toolbarSource = readFileSync(
  new URL('./pricing-toolbar.tsx', import.meta.url),
  'utf8'
)
const pricingSource = readFileSync(
  new URL('../index.tsx', import.meta.url),
  'utf8'
)

describe('pricing search results relationship', () => {
  test('connects the search field to one stable described result region', () => {
    assert.match(searchSource, /aria-controls=\{props\.controls\}/)
    assert.match(searchSource, /aria-describedby=\{props\.describedBy\}/)
    assert.match(
      pricingSource,
      /controls='model-results'[\s\S]*?describedBy='model-results-status'/
    )
    assert.match(
      pricingSource,
      /id='model-results'[\s\S]*?role='region'[\s\S]*?aria-labelledby='model-catalog-title model-results-status'[\s\S]*?tabIndex=\{-1\}/
    )
  })

  test('announces a complete result summary for search and filter changes', () => {
    assert.match(toolbarSource, /id='model-results-status'/)
    assert.match(toolbarSource, /role='status'/)
    assert.match(toolbarSource, /aria-live='polite'/)
    assert.match(toolbarSource, /aria-atomic='true'/)
    assert.match(
      toolbarSource,
      /Showing \{\{filteredCount\}\} of \{\{totalCount\}\} models/
    )
    assert.match(
      pricingSource,
      /isResultSetFiltered=\{\s*hasActiveFilters \|\| Boolean\(searchInput\.trim\(\)\)\s*\}/
    )
  })

  test('localizes the filtered result summary in every interface language', () => {
    const key = 'Showing {{filteredCount}} of {{totalCount}} models'

    for (const language of ['en', 'zh', 'zh-TW', 'fr', 'ru', 'ja', 'vi']) {
      const locale = JSON.parse(
        readFileSync(
          new URL(`../../../i18n/locales/${language}.json`, import.meta.url),
          'utf8'
        )
      ).translation as Record<string, string>

      assert.ok(locale[key]?.trim(), `${language} is missing ${key}`)
    }
  })

  test('renders the English search relationship and live result copy', async () => {
    const i18n = createInstance()
    await i18n.init({
      lng: 'en',
      fallbackLng: 'en',
      nsSeparator: false,
      resources: { en: { translation: {} } },
    })
    const runtimeGlobal = globalThis as typeof globalThis & {
      React?: typeof React
    }
    const previousReact = runtimeGlobal.React
    runtimeGlobal.React = React

    const render = (element: React.ReactElement) =>
      renderToStaticMarkup(
        React.createElement(I18nextProvider, { i18n }, element)
      )

    let searchHtml: string
    let filteredSummaryHtml: string
    let completeSummaryHtml: string
    try {
      searchHtml = render(
        React.createElement(SearchBar, {
          value: '',
          onChange: () => undefined,
          onClear: () => undefined,
          controls: 'model-results',
          describedBy: 'model-results-status',
        })
      )
      filteredSummaryHtml = render(
        React.createElement(PricingResultSummary, {
          filteredCount: 3,
          totalCount: 42,
          isResultSetFiltered: true,
        })
      )
      completeSummaryHtml = render(
        React.createElement(PricingResultSummary, {
          filteredCount: 42,
          totalCount: 42,
          isResultSetFiltered: false,
        })
      )
    } finally {
      if (previousReact) runtimeGlobal.React = previousReact
      else Reflect.deleteProperty(runtimeGlobal, 'React')
    }

    assert.match(searchHtml, /aria-controls="model-results"/)
    assert.match(searchHtml, /aria-describedby="model-results-status"/)
    assert.match(searchHtml, /<svg[^>]*aria-hidden="true"/)
    assert.match(
      filteredSummaryHtml,
      /<p id="model-results-status" role="status" aria-live="polite" aria-atomic="true"[^>]*>Showing 3 of 42 models<\/p>/
    )
    assert.match(completeSummaryHtml, />42<\/span><span>models<\/span>/)
  })
})
