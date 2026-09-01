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

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { createInstance } from 'i18next'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { I18nextProvider } from 'react-i18next'

import type { PricingModel } from '../types'
import { ModelCardGrid } from './model-card-grid'

function createModel(index: number): PricingModel {
  return {
    id: index,
    model_name: `lake-test-model-${index}`,
    description: 'Controlled model for catalog rendering tests.',
    quota_type: 0,
    model_ratio: 1,
    completion_ratio: 2,
    enable_groups: ['default'],
    supported_endpoint_types: ['chat/completions'],
  }
}

test('renders model cards as named list items with announced pagination', async () => {
  const models = Array.from({ length: 21 }, (_, index) =>
    createModel(index + 1)
  )
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const i18n = createInstance()
  await i18n.init({
    lng: 'en',
    fallbackLng: 'en',
    nsSeparator: false,
    resources: { en: { translation: {} } },
  })
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () =>
      React.createElement(
        I18nextProvider,
        { i18n },
        React.createElement(
          QueryClientProvider,
          { client: queryClient },
          React.createElement(ModelCardGrid, {
            models,
            onModelClick: () => undefined,
          })
        )
      ),
  })
  const modelRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: 'pricing/$modelId',
    component: () => null,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, modelRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()

  const runtimeGlobal = globalThis as typeof globalThis & {
    React?: typeof React
  }
  const previousReact = runtimeGlobal.React
  runtimeGlobal.React = React

  let html: string
  try {
    html = renderToStaticMarkup(React.createElement(RouterProvider, { router }))
  } finally {
    queryClient.clear()
    if (previousReact) runtimeGlobal.React = previousReact
    else Reflect.deleteProperty(runtimeGlobal, 'React')
  }

  assert.match(html, /<ul aria-label="Model results"/)
  assert.equal((html.match(/<li/g) ?? []).length, 20)
  assert.match(html, /aria-label="View lake-test-model-1 details"/)
  assert.match(html, /aria-label="Copy lake-test-model-1 model ID"/)
  assert.match(html, /title="Copy lake-test-model-1 model ID"/)
  assert.match(html, /<nav aria-label="Model catalog pagination"/)
  assert.match(
    html,
    /<p aria-live="polite" aria-atomic="true"[^>]*>Page 1 of 2<\/p>/
  )
})
