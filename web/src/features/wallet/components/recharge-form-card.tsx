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
import { Check, ExternalLink, Gift, Loader2 } from 'lucide-react'
import { useState, useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { formatLocalCurrencyAmount } from '@/lib/currency'
import { cn } from '@/lib/utils'

import { DEFAULT_DISCOUNT_RATE, PAYMENT_TYPES } from '../constants'
import {
  formatCurrency,
  getDiscountLabel,
  getPaymentIcon,
  getMinTopupAmount,
} from '../lib'
import type {
  PaymentMethod,
  PresetAmount,
  TopupInfo,
  CreemProduct,
  WaffoPayMethod,
} from '../types'
import { CreemProductsSection } from './creem-products-section'

interface RechargeFormCardProps {
  topupInfo: TopupInfo | null
  presetAmounts: PresetAmount[]
  selectedPreset: number | null
  onSelectPreset: (preset: PresetAmount) => void
  topupAmount: number
  onTopupAmountChange: (amount: number) => void
  paymentAmount: number
  calculating: boolean
  selectedMethodKey: string | null
  onPaymentMethodSelect: (method: PaymentMethod) => void
  onPay: () => void
  paying: boolean
  redemptionCode: string
  onRedemptionCodeChange: (code: string) => void
  onRedeem: () => void
  redeeming: boolean
  topupLink?: string
  loading?: boolean
  usdExchangeRate?: number
  creemProducts?: CreemProduct[]
  enableCreemTopup?: boolean
  onCreemProductSelect?: (product: CreemProduct) => void
  enableWaffoTopup?: boolean
  waffoPayMethods?: WaffoPayMethod[]
  waffoMinTopup?: number
  onWaffoMethodSelect?: (method: WaffoPayMethod, index: number) => void
  enableWaffoPancakeTopup?: boolean
}

type MethodOption = {
  key: string
  name: string
  icon: ReactNode
  minTopup: number
  select: () => void
}

export function RechargeFormCard({
  topupInfo,
  presetAmounts,
  selectedPreset,
  onSelectPreset,
  topupAmount,
  onTopupAmountChange,
  paymentAmount,
  calculating,
  selectedMethodKey,
  onPaymentMethodSelect,
  onPay,
  paying,
  redemptionCode,
  onRedemptionCodeChange,
  onRedeem,
  redeeming,
  topupLink,
  loading,
  usdExchangeRate = 1,
  creemProducts,
  enableCreemTopup,
  onCreemProductSelect,
  enableWaffoTopup,
  waffoPayMethods,
  waffoMinTopup,
  onWaffoMethodSelect,
  enableWaffoPancakeTopup,
}: RechargeFormCardProps) {
  const { t } = useTranslation()
  const [localAmount, setLocalAmount] = useState(topupAmount.toString())

  useEffect(() => {
    // Empty string must survive, otherwise the field can never be cleared
    setLocalAmount((prev) =>
      prev === '' && topupAmount === 0 ? prev : topupAmount.toString()
    )
  }, [topupAmount])

  const handleAmountChange = (value: string) => {
    setLocalAmount(value)
    const numValue = Number.parseInt(value) || 0
    if (numValue >= 0) {
      onTopupAmountChange(numValue)
    }
  }

  const hasConfigurableTopup =
    topupInfo?.enable_online_topup ||
    topupInfo?.enable_stripe_topup ||
    enableWaffoTopup ||
    enableWaffoPancakeTopup
  const hasCreemProducts =
    !!enableCreemTopup &&
    Array.isArray(creemProducts) &&
    creemProducts.length > 0 &&
    !!onCreemProductSelect
  const minTopup = getMinTopupAmount(topupInfo)
  const redemptionEnabled = topupInfo?.enable_redemption !== false

  const methods: MethodOption[] = (topupInfo?.pay_methods ?? []).map(
    (method) => ({
      key: method.type,
      name: method.name,
      icon: getPaymentIcon(method.type, 'size-4', method.icon, method.name),
      minTopup: Math.max(method.min_topup || 0, minTopup),
      select: () => onPaymentMethodSelect(method),
    })
  )
  if (enableWaffoTopup && onWaffoMethodSelect) {
    waffoPayMethods?.forEach((method, index) => {
      methods.push({
        key: `waffo-${index}`,
        name: method.name,
        icon: method.icon ? (
          <img src={method.icon} alt='' className='size-4 object-contain' />
        ) : (
          getPaymentIcon(PAYMENT_TYPES.WAFFO, 'size-4')
        ),
        minTopup: waffoMinTopup || 0,
        select: () => onWaffoMethodSelect(method, index),
      })
    })
  }

  const selectedMethod = methods.find((m) => m.key === selectedMethodKey)
  const belowMinimum = !!selectedMethod && topupAmount < selectedMethod.minTopup
  const discount = topupInfo?.discount?.[topupAmount] || DEFAULT_DISCOUNT_RATE
  const hasDiscount = discount < DEFAULT_DISCOUNT_RATE && paymentAmount > 0
  const originalAmount = hasDiscount ? paymentAmount / discount : paymentAmount
  // Stripe always charges in the USD price configured on the Stripe side;
  // the other gateways charge the configured CNY price.
  const payCurrencyPrefix =
    selectedMethodKey === PAYMENT_TYPES.STRIPE ? '$' : '¥'
  const formatPay = (amount: number) =>
    `${payCurrencyPrefix}${formatCurrency(amount)}`
  const credits = formatLocalCurrencyAmount(topupAmount * usdExchangeRate, {
    digitsLarge: 2,
    digitsSmall: 2,
    abbreviate: false,
  })
  const customSelected = selectedPreset === null
  // A lone payment method needs no picker.
  const showMethodPicker = methods.length > 1

  const tileClass = (active: boolean) =>
    cn(
      'focus-visible:ring-ring/40 relative flex flex-col items-center justify-center rounded-xl border transition-[background-color,border-color,box-shadow] outline-none focus-visible:ring-2',
      active
        ? 'border-primary bg-primary/[0.04] shadow-[0_0_0_1px_var(--primary)]'
        : 'bg-card hover:border-foreground/20 hover:bg-muted/40'
    )
  const checkBadge = (
    <span className='bg-primary text-primary-foreground absolute top-2 right-2 flex size-4 items-center justify-center rounded-full'>
      <Check aria-hidden='true' className='size-2.5' strokeWidth={3} />
    </span>
  )

  const orderSummary = (
    <dl className='flex flex-col gap-3 text-[13px]'>
      <div className='flex items-center justify-between'>
        <dt className='text-muted-foreground'>{t('Top-up amount')}</dt>
        <dd className='tabular-nums'>
          {calculating ? (
            <Skeleton className='h-4 w-14' />
          ) : (
            formatPay(originalAmount)
          )}
        </dd>
      </div>
      {hasDiscount && !calculating ? (
        <div className='flex items-center justify-between'>
          <dt className='text-muted-foreground'>{t('Discount')}</dt>
          <dd className='text-success tabular-nums'>
            -{formatPay(originalAmount - paymentAmount)}
          </dd>
        </div>
      ) : null}
      <div className='flex items-center justify-between'>
        <dt className='text-muted-foreground'>{t('You receive')}</dt>
        <dd className='font-medium tabular-nums'>
          {t('{{amount}} credits', { amount: credits })}
        </dd>
      </div>
      <div className='border-border/70 mt-1 flex items-end justify-between border-t pt-4'>
        <dt className='font-medium'>{t('Total due')}</dt>
        <dd className='text-2xl font-bold tracking-tight tabular-nums'>
          {calculating ? (
            <Skeleton className='h-7 w-20' />
          ) : (
            formatPay(paymentAmount)
          )}
        </dd>
      </div>
    </dl>
  )

  if (loading) {
    return (
      <div className='bg-card grid overflow-hidden rounded-2xl shadow-[0_0_0_0.5px_var(--border)] lg:grid-cols-[minmax(0,1fr)_22rem]'>
        <div className='space-y-4 p-5 sm:p-6'>
          <Skeleton className='h-5 w-28' />
          <div className='grid grid-cols-3 gap-2 sm:grid-cols-5'>
            {['a', 'b', 'c', 'd', 'e'].map((key) => (
              <Skeleton key={key} className='h-12 rounded-xl' />
            ))}
          </div>
          <Skeleton className='h-32 rounded-xl' />
        </div>
        <div className='bg-muted/40 space-y-4 p-5 sm:p-6'>
          <Skeleton className='h-5 w-28' />
          <Skeleton className='h-14 rounded-xl' />
          <Skeleton className='h-11 rounded-xl' />
        </div>
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      {hasConfigurableTopup ? (
        <div className='bg-card grid overflow-hidden rounded-2xl shadow-[0_0_0_0.5px_var(--border)] lg:grid-cols-[minmax(0,1fr)_22rem]'>
          {/* Amount and payment method */}
          <div className='flex flex-col gap-6 p-5 sm:p-7'>
            <div className='flex flex-col gap-1'>
              <h2 className='text-base font-semibold'>{t('Buy credits')}</h2>
              <p className='text-muted-foreground text-[13px]'>
                {t('One balance for every model on Nexlane.')}
              </p>
            </div>

            <div className='flex flex-col gap-2.5'>
              <Label className='text-muted-foreground text-xs font-medium'>
                {t('Select amount')}
              </Label>
              <div
                role='radiogroup'
                aria-label={t('Select amount')}
                className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'
              >
                {presetAmounts.map((preset) => {
                  const presetDiscount =
                    preset.discount ||
                    topupInfo?.discount?.[preset.value] ||
                    DEFAULT_DISCOUNT_RATE
                  const active = selectedPreset === preset.value
                  return (
                    <button
                      key={preset.value}
                      type='button'
                      role='radio'
                      aria-checked={active}
                      onClick={() => onSelectPreset(preset)}
                      className={cn(tileClass(active), 'h-[4.5rem] gap-0.5')}
                    >
                      <span className='text-xl font-bold tracking-tight tabular-nums'>
                        {formatLocalCurrencyAmount(
                          preset.value * usdExchangeRate,
                          { digitsLarge: 0, digitsSmall: 2, abbreviate: false }
                        )}
                      </span>
                      {presetDiscount < DEFAULT_DISCOUNT_RATE ? (
                        <span className='text-success text-[11px] font-medium'>
                          {getDiscountLabel(presetDiscount)}
                        </span>
                      ) : null}
                      {active ? checkBadge : null}
                    </button>
                  )
                })}
                <button
                  type='button'
                  role='radio'
                  aria-checked={customSelected}
                  onClick={() => onTopupAmountChange(topupAmount)}
                  className={cn(
                    tileClass(customSelected),
                    'text-muted-foreground h-[4.5rem] text-sm font-medium',
                    customSelected && 'text-foreground'
                  )}
                >
                  {t('Custom')}
                  {customSelected ? checkBadge : null}
                </button>
              </div>
              {customSelected ? (
                <Input
                  id='topup-amount'
                  type='number'
                  inputMode='numeric'
                  aria-label={t('Custom Amount')}
                  value={localAmount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  min={minTopup}
                  placeholder={t('Minimum {{amount}}', { amount: minTopup })}
                  className='h-11 rounded-xl text-base tabular-nums'
                  autoFocus={presetAmounts.length > 0}
                />
              ) : null}
            </div>

            {showMethodPicker ? (
              <div className='flex flex-col gap-2.5'>
                <Label className='text-muted-foreground text-xs font-medium'>
                  {t('Payment Method')}
                </Label>
                <div
                  role='radiogroup'
                  aria-label={t('Payment Method')}
                  className='grid gap-2.5 sm:grid-cols-2'
                >
                  {methods.map((method) => {
                    const active = method.key === selectedMethodKey
                    const tooLow = topupAmount < method.minTopup
                    return (
                      <button
                        key={method.key}
                        type='button'
                        role='radio'
                        aria-checked={active}
                        onClick={method.select}
                        className={cn(
                          tileClass(active),
                          'h-12 flex-row justify-start gap-2.5 px-4 text-left text-sm'
                        )}
                      >
                        {method.icon}
                        <span className='min-w-0 flex-1 truncate font-medium'>
                          {method.name}
                        </span>
                        {tooLow ? (
                          <span className='text-muted-foreground shrink-0 pr-5 text-xs'>
                            {t('Minimum {{amount}}', {
                              amount: method.minTopup,
                            })}
                          </span>
                        ) : null}
                        {active ? checkBadge : null}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}
            {methods.length === 0 ? (
              <Alert>
                <AlertDescription>
                  {t(
                    'No payment methods available. Please contact administrator.'
                  )}
                </AlertDescription>
              </Alert>
            ) : null}
          </div>

          {/* Order summary and checkout */}
          <div className='bg-muted/40 flex flex-col gap-6 p-5 sm:p-7'>
            <h2 className='text-base font-semibold'>{t('Order summary')}</h2>
            {orderSummary}
            <div className='mt-auto flex flex-col gap-3'>
              <Button
                size='lg'
                className='h-11 w-full rounded-xl text-sm font-semibold'
                onClick={onPay}
                disabled={
                  !selectedMethod ||
                  belowMinimum ||
                  calculating ||
                  paying ||
                  paymentAmount <= 0
                }
              >
                {paying ? (
                  <Loader2 aria-hidden='true' className='size-4 animate-spin' />
                ) : null}
                {belowMinimum && selectedMethod
                  ? t('Minimum {{amount}}', {
                      amount: selectedMethod.minTopup,
                    })
                  : t('Pay {{amount}}', {
                      amount: calculating ? '…' : formatPay(paymentAmount),
                    })}
              </Button>
              <p className='text-muted-foreground text-center text-xs leading-5'>
                {t(
                  'You will be redirected to a secure checkout. Credits are added to your balance once payment completes.'
                )}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {!hasConfigurableTopup && !hasCreemProducts ? (
        <Alert>
          <AlertDescription>
            {t(
              'Online topup is not enabled. Please use redemption code or contact administrator.'
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      {hasCreemProducts ? (
        <section className='flex flex-col gap-3 rounded-2xl border p-5 sm:p-6'>
          <h2 className='text-base font-semibold'>{t('Creem Payment')}</h2>
          <CreemProductsSection
            products={creemProducts}
            onProductSelect={onCreemProductSelect}
          />
        </section>
      ) : null}

      {redemptionEnabled ? (
        <div className='flex flex-col gap-2 rounded-2xl border px-5 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6'>
          <Label
            htmlFor='redemption-code'
            className='flex shrink-0 items-center gap-2 text-sm font-medium'
          >
            <Gift aria-hidden='true' className='text-muted-foreground size-4' />
            {t('Have a Code?')}
          </Label>
          <div className='flex min-w-0 flex-1 gap-2'>
            <Input
              id='redemption-code'
              value={redemptionCode}
              onChange={(e) => onRedemptionCodeChange(e.target.value)}
              placeholder={t('Enter your redemption code')}
              className='h-9 min-w-0 flex-1'
            />
            <Button
              onClick={onRedeem}
              disabled={redeeming || !redemptionCode}
              variant='outline'
              className='h-9 px-4'
            >
              {redeeming ? (
                <Loader2 aria-hidden='true' className='size-4 animate-spin' />
              ) : null}
              {t('Redeem')}
            </Button>
          </div>
          {topupLink ? (
            <a
              href={topupLink}
              target='_blank'
              rel='noopener noreferrer'
              className='text-muted-foreground hover:text-foreground inline-flex shrink-0 items-center gap-1 text-xs underline-offset-4 hover:underline'
            >
              {t('Get one here')}
              <ExternalLink aria-hidden='true' className='size-3' />
            </a>
          ) : null}
        </div>
      ) : (
        <Alert>
          <AlertDescription>
            {t(
              'Redemption codes are disabled until the administrator confirms compliance terms.'
            )}
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
