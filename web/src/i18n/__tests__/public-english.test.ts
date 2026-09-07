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

import { createInstance } from 'i18next'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  getI18n,
  initReactI18next,
  setI18n,
  useTranslation,
} from 'react-i18next'

function NavigationLabel() {
  const { t } = useTranslation()
  return createElement('span', null, t('Home'))
}

test('English public content does not replace the global Console language', async () => {
  const previousI18n = getI18n()
  const interfaceI18n = createInstance()
  await interfaceI18n.use(initReactI18next).init({
    lng: 'zhCN',
    resources: { zhCN: { translation: { Home: '主页' } } },
    initAsync: false,
  })

  try {
    const { PublicEnglishBoundary } = await import('../public-english')
    assert.equal(getI18n(), interfaceI18n)
    assert.equal(
      renderToStaticMarkup(
        createElement(
          PublicEnglishBoundary,
          null,
          createElement(NavigationLabel)
        )
      ),
      '<span>Home</span>'
    )
    assert.equal(
      renderToStaticMarkup(createElement(NavigationLabel)),
      '<span>主页</span>'
    )
  } finally {
    setI18n(previousI18n)
  }
})
