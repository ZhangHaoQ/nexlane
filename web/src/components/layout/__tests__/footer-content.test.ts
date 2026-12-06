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

import { useSystemConfigStore } from '@/stores/system-config-store'

import { Footer } from '../components/footer'

test('custom footer content preserves product navigation and required attribution', async () => {
  const originalState = useSystemConfigStore.getState()
  const runtime = globalThis as typeof globalThis & { React?: typeof React }
  const previousReact = runtime.React
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(['status'], {})
  const i18n = createInstance()
  await i18n.init({
    lng: 'en',
    resources: { en: { translation: {} } },
    initAsync: false,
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
          React.createElement(Footer, {})
        )
      ),
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  try {
    runtime.React = React
    useSystemConfigStore
      .getState()
      .setConfig({ footerHtml: '<p>Custom operator notice</p>' })
    await router.load()
    const html = renderToStaticMarkup(
      React.createElement(RouterProvider, { router })
    )
    for (const href of [
      '/docs',
      '/pricing',
      '/openai-compatible-api',
      '/llm-cost-calculator',
    ]) {
      assert.ok(html.includes(`href="${href}"`), href)
    }
    assert.ok(!html.includes('https://github.com/QuantumNous/new-api'))
    assert.ok(
      !html
        .replaceAll(/<[^>]*>/g, '')
        .includes('Frontend design and development by New API contributors.')
    )
  } finally {
    useSystemConfigStore.setState(originalState, true)
    queryClient.clear()
    runtime.React = previousReact
  }
})
