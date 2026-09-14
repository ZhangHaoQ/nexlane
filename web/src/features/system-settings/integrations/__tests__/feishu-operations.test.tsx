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
import { after, test } from 'node:test'

import { Window } from 'happy-dom'

const win = new Window()
for (const key of [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Node',
  'Element',
  'Event',
  'MutationObserver',
  'getComputedStyle',
] as const) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: win[key],
  })
}
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { QueryClient, QueryClientProvider, notifyManager } =
  await import('@tanstack/react-query')
const { createInstance } = await import('i18next')
const { I18nextProvider, initReactI18next } = await import('react-i18next')
const { FeishuOperationsPanel } = await import('../feishu-operations')
const { api } = await import('@/lib/api')
const i18n = createInstance()
await i18n
  .use(initReactI18next)
  .init({ lng: 'en', resources: { en: { translation: {} } } })
;(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true
notifyManager.setScheduler(queueMicrotask)
after(() => win.close())

for (const configured of [false, true]) {
  test(`when bot configured=${configured}, test availability and pending status remain explicit`, async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    })
    client.setQueryData(['feishu-operations'], {
      configured,
      queue: { pending: 3, retrying: 2, oldest_pending: 0, last_delivered: 0 },
    })
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    try {
      await act(async () =>
        root.render(
          <QueryClientProvider client={client}>
            <I18nextProvider i18n={i18n}>
              <FeishuOperationsPanel />
            </I18nextProvider>
          </QueryClientProvider>
        )
      )
      const button = [...container.querySelectorAll('button')].find(
        (item) => item.textContent === 'Queue Feishu test'
      )
      assert.ok(button)
      assert.equal(button.disabled, !configured)
      assert.match(container.textContent ?? '', /Pending notifications3/)
      assert.match(container.textContent ?? '', /Retrying notifications2/)
      assert.match(
        container.textContent ?? '',
        /Last accepted by FeishuNone yet/
      )
      if (!configured) {
        assert.match(container.textContent ?? '', /No bot configured/)
      }
    } finally {
      await act(async () => root.unmount())
      client.clear()
      container.remove()
    }
  })
}

test('queue test distinguishes successful enqueue from actual receipt and reports failure', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  const status = {
    configured: true,
    queue: { pending: 0, retrying: 0, oldest_pending: 0, last_delivered: 0 },
  }
  client.setQueryData(['feishu-operations'], status)
  const original = api.defaults.adapter
  let reject = false
  api.defaults.adapter = async (config) => ({
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
    data:
      config.method === 'post'
        ? { success: !reject }
        : { success: true, data: status },
  })
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <I18nextProvider i18n={i18n}>
            <FeishuOperationsPanel />
          </I18nextProvider>
        </QueryClientProvider>
      )
    )
    const button = [...container.querySelectorAll('button')].find(
      (item) => item.textContent === 'Queue Feishu test'
    )
    assert.ok(button)
    await act(async () => button.click())
    assert.match(
      container.querySelector('[role="status"]')?.textContent ?? '',
      /Test queued. Confirm receipt/
    )
    reject = true
    await act(async () => button.click())
    assert.match(
      container.querySelector('[role="alert"]')?.textContent ?? '',
      /Unable to queue Feishu test/
    )
    assert.equal(container.querySelector('[role="status"]'), null)
  } finally {
    await act(async () => root.unmount())
    api.defaults.adapter = original
    client.clear()
    container.remove()
  }
})
