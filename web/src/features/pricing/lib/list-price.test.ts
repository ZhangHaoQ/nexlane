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

import type { PricingModel } from '../types'
import { scaleBillingExprPrices } from './billing-expr'
import { withListPriceCNY } from './list-price'
import { getTokenPriceUsdPerMillion } from './price'

const usdModel: PricingModel = {
  id: 1,
  model_name: 'hy3',
  quota_type: 0,
  model_ratio: 0.066,
  completion_ratio: 4,
  cache_ratio: 0.25,
  enable_groups: ['default'],
  group_ratio: { default: 1 },
}

test('a yuan list price survives the catalog conversion at the rate', () => {
  const cny = withListPriceCNY(
    {
      ...usdModel,
      list_price_cny: {
        model_ratio: 0.5,
        completion_ratio: 4,
        cache_ratio: 0.2,
      },
    },
    6.67
  )
  const inputYuan = getTokenPriceUsdPerMillion(cny, 'input') * 6.67
  assert.equal(Number(inputYuan.toPrecision(10)), 1)
  assert.equal(cny.cache_ratio, 0.2)
})

test('models without a yuan list price keep their USD price', () => {
  assert.equal(withListPriceCNY(usdModel, 6.67), usdModel)
})

test('scaling an expression touches prices, not conditions', () => {
  assert.equal(
    scaleBillingExprPrices(
      'len <= 512000 ? tier("base", p * 2 + c * 8 + cr * 0.04) : tier("long", p * 4)',
      0.5
    ),
    'len <= 512000 ? tier("base", p * 1 + c * 4 + cr * 0.02) : tier("long", p * 2)'
  )
})
