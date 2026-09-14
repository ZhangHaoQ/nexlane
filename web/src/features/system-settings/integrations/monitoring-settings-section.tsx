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
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import * as z from 'zod'

import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

import { startCommerceMonitorTask } from '../api'
import {
  SettingsForm,
  SettingsSwitchContent,
  SettingsSwitchItem,
} from '../components/settings-form-layout'
import { SettingsPageFormActions } from '../components/settings-page-context'
import { SettingsSection } from '../components/settings-section'
import { useResetForm } from '../hooks/use-reset-form'
import { useUpdateOption } from '../hooks/use-update-option'
import { safeNumberFieldProps } from '../utils/numeric-field'

const numericString = z.string().refine((value) => {
  const trimmed = value.trim()
  if (!trimmed) return true
  return !Number.isNaN(Number(trimmed)) && Number(trimmed) >= 0
}, 'Enter a non-negative number or leave empty')

const monitoringSchema = z.object({
  QuotaRemindThreshold: numericString,
  perf_metrics_setting: z.object({
    enabled: z.boolean(),
    flush_interval: z.coerce.number().min(1),
    bucket_time: z.enum(['minute', '5min', 'hour']),
    retention_days: z.coerce.number().min(0),
  }),
  monitor_setting: z.object({
    commerce_monitor_enabled: z.boolean(),
    commerce_monitor_minutes: z.coerce.number().min(1),
    commerce_pending_order_minutes: z.coerce.number().min(1),
    commerce_low_balance_threshold: z.coerce.number().min(0),
    commerce_balance_stale_minutes: z.coerce.number().min(1),
    commerce_monitor_notify: z.boolean(),
  }),
})

type MonitoringFormInput = z.input<typeof monitoringSchema>
type MonitoringFormValues = z.output<typeof monitoringSchema>

type FlatMonitoringDefaults = {
  QuotaRemindThreshold: string
  'perf_metrics_setting.enabled': boolean
  'perf_metrics_setting.flush_interval': number
  'perf_metrics_setting.bucket_time': 'minute' | '5min' | 'hour'
  'perf_metrics_setting.retention_days': number
  'monitor_setting.commerce_monitor_enabled': boolean
  'monitor_setting.commerce_monitor_minutes': number
  'monitor_setting.commerce_pending_order_minutes': number
  'monitor_setting.commerce_low_balance_threshold': number
  'monitor_setting.commerce_balance_stale_minutes': number
  'monitor_setting.commerce_monitor_notify': boolean
}

type MonitoringSettingsSectionProps = {
  defaultValues: FlatMonitoringDefaults
}

const buildFormDefaults = (
  defaults: MonitoringSettingsSectionProps['defaultValues']
): MonitoringFormInput => ({
  QuotaRemindThreshold: defaults.QuotaRemindThreshold ?? '',
  perf_metrics_setting: {
    enabled: defaults['perf_metrics_setting.enabled'],
    flush_interval: defaults['perf_metrics_setting.flush_interval'],
    bucket_time: defaults['perf_metrics_setting.bucket_time'],
    retention_days: defaults['perf_metrics_setting.retention_days'],
  },
  monitor_setting: {
    commerce_monitor_enabled:
      defaults['monitor_setting.commerce_monitor_enabled'],
    commerce_monitor_minutes:
      defaults['monitor_setting.commerce_monitor_minutes'],
    commerce_pending_order_minutes:
      defaults['monitor_setting.commerce_pending_order_minutes'],
    commerce_low_balance_threshold:
      defaults['monitor_setting.commerce_low_balance_threshold'],
    commerce_balance_stale_minutes:
      defaults['monitor_setting.commerce_balance_stale_minutes'],
    commerce_monitor_notify:
      defaults['monitor_setting.commerce_monitor_notify'],
  },
})

const normalizeDefaults = (
  defaults: MonitoringSettingsSectionProps['defaultValues']
): FlatMonitoringDefaults => ({
  QuotaRemindThreshold: (defaults.QuotaRemindThreshold ?? '').trim(),
  'perf_metrics_setting.enabled': defaults['perf_metrics_setting.enabled'],
  'perf_metrics_setting.flush_interval':
    defaults['perf_metrics_setting.flush_interval'],
  'perf_metrics_setting.bucket_time':
    defaults['perf_metrics_setting.bucket_time'],
  'perf_metrics_setting.retention_days':
    defaults['perf_metrics_setting.retention_days'],
  'monitor_setting.commerce_monitor_enabled':
    defaults['monitor_setting.commerce_monitor_enabled'],
  'monitor_setting.commerce_monitor_minutes':
    defaults['monitor_setting.commerce_monitor_minutes'],
  'monitor_setting.commerce_pending_order_minutes':
    defaults['monitor_setting.commerce_pending_order_minutes'],
  'monitor_setting.commerce_low_balance_threshold':
    defaults['monitor_setting.commerce_low_balance_threshold'],
  'monitor_setting.commerce_balance_stale_minutes':
    defaults['monitor_setting.commerce_balance_stale_minutes'],
  'monitor_setting.commerce_monitor_notify':
    defaults['monitor_setting.commerce_monitor_notify'],
})

const normalizeFormValues = (
  values: MonitoringFormValues
): FlatMonitoringDefaults => ({
  QuotaRemindThreshold: values.QuotaRemindThreshold.trim(),
  'perf_metrics_setting.enabled': values.perf_metrics_setting.enabled,
  'perf_metrics_setting.flush_interval':
    values.perf_metrics_setting.flush_interval,
  'perf_metrics_setting.bucket_time': values.perf_metrics_setting.bucket_time,
  'perf_metrics_setting.retention_days':
    values.perf_metrics_setting.retention_days,
  'monitor_setting.commerce_monitor_enabled':
    values.monitor_setting.commerce_monitor_enabled,
  'monitor_setting.commerce_monitor_minutes':
    values.monitor_setting.commerce_monitor_minutes,
  'monitor_setting.commerce_pending_order_minutes':
    values.monitor_setting.commerce_pending_order_minutes,
  'monitor_setting.commerce_low_balance_threshold':
    values.monitor_setting.commerce_low_balance_threshold,
  'monitor_setting.commerce_balance_stale_minutes':
    values.monitor_setting.commerce_balance_stale_minutes,
  'monitor_setting.commerce_monitor_notify':
    values.monitor_setting.commerce_monitor_notify,
})

export function MonitoringSettingsSection({
  defaultValues,
}: MonitoringSettingsSectionProps) {
  const { t } = useTranslation()
  const updateOption = useUpdateOption()
  const [isRunningCommerceMonitor, setIsRunningCommerceMonitor] =
    useState(false)
  const baselineRef = useRef<FlatMonitoringDefaults>(
    normalizeDefaults(defaultValues)
  )
  const baselineSerializedRef = useRef<string>(
    JSON.stringify(normalizeDefaults(defaultValues))
  )

  const formDefaults = useMemo(
    () => buildFormDefaults(defaultValues),
    [defaultValues]
  )

  const form = useForm<MonitoringFormInput, unknown, MonitoringFormValues>({
    resolver: zodResolver(monitoringSchema),
    defaultValues: formDefaults,
  })

  useResetForm(form, formDefaults)

  useEffect(() => {
    const normalized = normalizeDefaults(defaultValues)
    const serialized = JSON.stringify(normalized)
    if (serialized === baselineSerializedRef.current) return
    baselineRef.current = normalized
    baselineSerializedRef.current = serialized
  }, [defaultValues])

  const perfMetricsEnabled = useWatch({
    control: form.control,
    name: 'perf_metrics_setting.enabled',
  })
  const commerceMonitorEnabled = useWatch({
    control: form.control,
    name: 'monitor_setting.commerce_monitor_enabled',
  })

  const runCommerceMonitor = async () => {
    setIsRunningCommerceMonitor(true)
    try {
      const response = await startCommerceMonitorTask()
      if (!response.success) {
        throw new Error(response.message || t('Failed to start monitor'))
      }
      toast.success(
        response.data?.created
          ? t('Order and balance check started')
          : t('An order and balance check is already running')
      )
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t('Failed to start monitor')
      )
    } finally {
      setIsRunningCommerceMonitor(false)
    }
  }

  const onSubmit = async (values: MonitoringFormValues) => {
    const normalized = normalizeFormValues(values)
    const updates = (
      Object.keys(normalized) as Array<keyof FlatMonitoringDefaults>
    ).filter((key) => normalized[key] !== baselineRef.current[key])

    if (updates.length === 0) {
      toast.info(t('No changes to save'))
      return
    }

    for (const key of updates) {
      await updateOption.mutateAsync({
        key,
        value: normalized[key],
      })
    }

    baselineRef.current = normalized
    baselineSerializedRef.current = JSON.stringify(normalized)
  }

  return (
    <SettingsSection title={t('Monitoring & Alerts')}>
      <Form {...form}>
        <SettingsForm
          onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
        >
          <SettingsPageFormActions
            onSave={() => void form.handleSubmit(onSubmit)()}
            isSaving={updateOption.isPending}
          />
          <FormField
            control={form.control}
            name='QuotaRemindThreshold'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('Quota reminder (tokens)')}</FormLabel>
                <FormControl>
                  <Input
                    type='number'
                    min={0}
                    step={1}
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
                  />
                </FormControl>
                <FormDescription>
                  {t('Send email alerts when a user falls below this quota')}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className='border-t pt-5'>
            <h4 className='font-medium'>{t('Orders and balances')}</h4>
            <p className='text-muted-foreground mt-1 text-xs'>
              {t(
                'Watch stale top-up orders, inconsistent payment states, user balance liability, and stored upstream channel balances.'
              )}
            </p>
          </div>

          <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <FormField
              control={form.control}
              name='monitor_setting.commerce_monitor_enabled'
              render={({ field }) => (
                <SettingsSwitchItem>
                  <SettingsSwitchContent>
                    <FormLabel>
                      {t('Enable order and balance monitor')}
                    </FormLabel>
                    <FormDescription>
                      {t(
                        'Runs on the master node and records every check as a system task.'
                      )}
                    </FormDescription>
                  </SettingsSwitchContent>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </SettingsSwitchItem>
              )}
            />
            <FormField
              control={form.control}
              name='monitor_setting.commerce_monitor_notify'
              render={({ field }) => (
                <SettingsSwitchItem>
                  <SettingsSwitchContent>
                    <FormLabel>{t('Notify root user')}</FormLabel>
                    <FormDescription>
                      {t(
                        'Sends alerts and recovery notices through the root notification method configured in Profile. Continuing issues repeat hourly.'
                      )}
                    </FormDescription>
                  </SettingsSwitchContent>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={!commerceMonitorEnabled}
                    />
                  </FormControl>
                </SettingsSwitchItem>
              )}
            />
            <FormField
              control={form.control}
              name='monitor_setting.commerce_monitor_minutes'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Check interval (minutes)')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={1}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!commerceMonitorEnabled}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='monitor_setting.commerce_pending_order_minutes'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('Pending order threshold (minutes)')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={1}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!commerceMonitorEnabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t('Pending orders older than this are reported as stale.')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='monitor_setting.commerce_low_balance_threshold'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Low channel balance threshold')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={0}
                      step='0.01'
                      {...safeNumberFieldProps(field)}
                      disabled={!commerceMonitorEnabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t(
                      'Provider balance units can differ; reconcile alerts against the upstream billing page.'
                    )}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='monitor_setting.commerce_balance_stale_minutes'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('Balance freshness threshold (minutes)')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={1}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!commerceMonitorEnabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t(
                      'Only channels with a previously recorded balance are checked for freshness.'
                    )}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className='flex justify-end'>
            <Button
              type='button'
              variant='outline'
              onClick={() => void runCommerceMonitor()}
              disabled={isRunningCommerceMonitor}
            >
              {isRunningCommerceMonitor
                ? t('Starting check...')
                : t('Run order and balance check now')}
            </Button>
          </div>

          <div>
            <h4 className='font-medium'>{t('Model performance metrics')}</h4>
            <p className='text-muted-foreground mt-1 text-xs'>
              {t(
                'Collect relay latency and success-rate metrics for the model square.'
              )}
            </p>
          </div>

          <div className='grid grid-cols-1 gap-4 md:grid-cols-4'>
            <FormField
              control={form.control}
              name='perf_metrics_setting.enabled'
              render={({ field }) => (
                <SettingsSwitchItem>
                  <SettingsSwitchContent>
                    <FormLabel>
                      {t('Enable model performance metrics')}
                    </FormLabel>
                  </SettingsSwitchContent>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </SettingsSwitchItem>
              )}
            />
            <FormField
              control={form.control}
              name='perf_metrics_setting.flush_interval'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Flush interval (minutes)')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={1}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!perfMetricsEnabled}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='perf_metrics_setting.bucket_time'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Aggregation bucket')}</FormLabel>
                  <Select
                    items={[
                      { value: 'minute', label: t('1 minute') },
                      { value: '5min', label: t('5 minutes') },
                      { value: 'hour', label: t('1 hour') },
                    ]}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={!perfMetricsEnabled}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent alignItemWithTrigger={false}>
                      <SelectGroup>
                        <SelectItem value='minute'>{t('1 minute')}</SelectItem>
                        <SelectItem value='5min'>{t('5 minutes')}</SelectItem>
                        <SelectItem value='hour'>{t('1 hour')}</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='perf_metrics_setting.retention_days'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Retention days')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={0}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!perfMetricsEnabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t('0 means data is kept permanently')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </SettingsForm>
      </Form>
    </SettingsSection>
  )
}
