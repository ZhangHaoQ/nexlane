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
import type { IconType } from 'react-icons'
import {
  LuBadgeDollarSign,
  LuBanknote,
  LuBitcoin,
  LuCircleDollarSign,
  LuCoins,
  LuCreditCard,
  LuDollarSign,
  LuGift,
  LuHandCoins,
  LuLandmark,
  LuPiggyBank,
  LuQrCode,
  LuReceipt,
  LuSmartphone,
  LuWallet,
} from 'react-icons/lu'
import {
  SiAlipay,
  SiAmericanexpress,
  SiApplepay,
  SiBinance,
  SiBitcoin,
  SiCashapp,
  SiCoinbase,
  SiEthereum,
  SiGooglepay,
  SiKlarna,
  SiLemonsqueezy,
  SiLitecoin,
  SiMastercard,
  SiPaddle,
  SiPaypal,
  SiQq,
  SiRevolut,
  SiSolana,
  SiStripe,
  SiTether,
  SiVenmo,
  SiVisa,
  SiWechat,
  SiWise,
} from 'react-icons/si'

/**
 * Icons an admin can name for a payment method. Only these are bundled:
 * resolving any react-icons name meant shipping all 31 packs (about 40 MB of
 * the build) for a field that needs a few payment marks. Other names render
 * nothing, as unknown names always did; an image URL still works for anything
 * else.
 */
export const PAYMENT_ICONS: Record<string, IconType> = {
  SiAlipay,
  SiAmericanexpress,
  SiApplepay,
  SiBinance,
  SiBitcoin,
  SiCashapp,
  SiCoinbase,
  SiEthereum,
  SiGooglepay,
  SiKlarna,
  SiLemonsqueezy,
  SiLitecoin,
  SiMastercard,
  SiPaddle,
  SiPaypal,
  SiQq,
  SiRevolut,
  SiSolana,
  SiStripe,
  SiTether,
  SiVenmo,
  SiVisa,
  SiWechat,
  SiWise,
  LuBadgeDollarSign,
  LuBanknote,
  LuBitcoin,
  LuCircleDollarSign,
  LuCoins,
  LuCreditCard,
  LuDollarSign,
  LuGift,
  LuHandCoins,
  LuLandmark,
  LuPiggyBank,
  LuQrCode,
  LuReceipt,
  LuSmartphone,
  LuWallet,
}
