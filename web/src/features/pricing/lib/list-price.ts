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
import type { PricingModel } from '../types'
import { scaleBillingExprPrices } from './billing-expr'

/**
 * The model as the catalog should price it in CNY. The catalog formats prices
 * as USD times the exchange rate, so a published yuan price is divided by the
 * rate here and comes back out unchanged. Models without a yuan list price
 * keep their USD price and are converted at the rate.
 */
export function withListPriceCNY(
  model: PricingModel,
  usdExchangeRate: number
): PricingModel {
  const list = model.list_price_cny
  if (!list || !(usdExchangeRate > 0)) return model
  const toUsd = 1 / usdExchangeRate
  return {
    ...model,
    model_ratio: list.model_ratio * toUsd,
    completion_ratio: list.completion_ratio ?? model.completion_ratio,
    cache_ratio:
      list.cache_ratio === undefined ? model.cache_ratio : list.cache_ratio,
    billing_expr:
      list.billing_expr && model.billing_expr
        ? scaleBillingExprPrices(list.billing_expr, toUsd)
        : model.billing_expr,
  }
}
