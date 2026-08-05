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
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'

import {
  SettingsForm,
  SettingsSwitchContent,
  SettingsSwitchItem,
} from '../components/settings-form-layout'
import { SettingsPageFormActions } from '../components/settings-page-context'
import { SettingsSection } from '../components/settings-section'
import { useUpdateOption } from '../hooks/use-update-option'
import { safeNumberFieldProps } from '../utils/numeric-field'
import {
  payloadLogSchema,
  type PayloadLogFormInput,
  type PayloadLogFormValues,
} from './payload-log-schema'
import { PayloadLogViewerDialog } from './payload-log-viewer-dialog'

type FlatPayloadLogDefaults = {
  'payload_log_setting.enabled': boolean
  'payload_log_setting.dir': string
  'payload_log_setting.max_body_kb': number
  'payload_log_setting.max_file_size_mb': number
  'payload_log_setting.max_backups': number
  'payload_log_setting.max_age_days': number
  'payload_log_setting.compress': boolean
  'payload_log_setting.queue_size': number
}

const buildFormDefaults = (
  defaults: FlatPayloadLogDefaults
): PayloadLogFormInput => ({
  payload_log_setting: {
    enabled: defaults['payload_log_setting.enabled'],
    dir: defaults['payload_log_setting.dir'] ?? '',
    max_body_kb: defaults['payload_log_setting.max_body_kb'],
    max_file_size_mb: defaults['payload_log_setting.max_file_size_mb'],
    max_backups: defaults['payload_log_setting.max_backups'],
    max_age_days: defaults['payload_log_setting.max_age_days'],
    compress: defaults['payload_log_setting.compress'],
    queue_size: defaults['payload_log_setting.queue_size'],
  },
})

const normalizeFormValues = (
  values: PayloadLogFormValues
): FlatPayloadLogDefaults => ({
  'payload_log_setting.enabled': values.payload_log_setting.enabled,
  'payload_log_setting.dir': values.payload_log_setting.dir ?? '',
  'payload_log_setting.max_body_kb': values.payload_log_setting.max_body_kb,
  'payload_log_setting.max_file_size_mb':
    values.payload_log_setting.max_file_size_mb,
  'payload_log_setting.max_backups': values.payload_log_setting.max_backups,
  'payload_log_setting.max_age_days': values.payload_log_setting.max_age_days,
  'payload_log_setting.compress': values.payload_log_setting.compress,
  'payload_log_setting.queue_size': values.payload_log_setting.queue_size,
})

interface Props {
  defaultValues: FlatPayloadLogDefaults
}

export function PayloadLogSection(props: Props) {
  const { t } = useTranslation()
  const updateOption = useUpdateOption()

  const formDefaults = useMemo(
    () => buildFormDefaults(props.defaultValues),
    [props.defaultValues]
  )

  const form = useForm<PayloadLogFormInput, unknown, PayloadLogFormValues>({
    resolver: zodResolver(payloadLogSchema),
    defaultValues: formDefaults,
  })

  const baselineRef = useRef<FlatPayloadLogDefaults>(props.defaultValues)
  const baselineSerializedRef = useRef<string>(
    JSON.stringify(props.defaultValues)
  )

  useEffect(() => {
    const serialized = JSON.stringify(props.defaultValues)
    if (serialized === baselineSerializedRef.current) return
    baselineRef.current = props.defaultValues
    baselineSerializedRef.current = serialized
    form.reset(buildFormDefaults(props.defaultValues))
  }, [props.defaultValues, form])

  const onSubmit = async (values: PayloadLogFormValues) => {
    const normalized = normalizeFormValues(values)
    const changedKeys = (
      Object.keys(normalized) as Array<keyof FlatPayloadLogDefaults>
    ).filter((key) => normalized[key] !== baselineRef.current[key])

    if (changedKeys.length === 0) {
      toast.info(t('No changes to save'))
      return
    }

    for (const key of changedKeys) {
      await updateOption.mutateAsync({
        key,
        value: normalized[key],
      })
    }

    baselineRef.current = normalized
    baselineSerializedRef.current = JSON.stringify(normalized)
    form.reset(buildFormDefaults(normalized))
  }

  const enabled = form.watch('payload_log_setting.enabled')
  const [viewerOpen, setViewerOpen] = useState(false)

  return (
    <SettingsSection title={t('Payload Logging')}>
      <Form {...form}>
        <SettingsForm onSubmit={form.handleSubmit(onSubmit)}>
          <SettingsPageFormActions
            onSave={form.handleSubmit(onSubmit)}
            isSaving={updateOption.isPending}
          />

          <div>
            <h4 className='font-medium'>
              {t('Request & Response Body Logging')}
            </h4>
            <p className='text-muted-foreground mt-1 text-xs'>
              {t(
                'Record the request and response bodies of model relay requests to a dedicated log file (JSON Lines), with automatic rotation and rolling deletion.'
              )}
            </p>
          </div>

          <Alert variant='destructive'>
            <AlertDescription>
              {t(
                'Payload logs may contain sensitive data such as user prompts and conversation content. Log files are stored on the gateway host. Enable only for debugging or compliance auditing, and protect the log directory accordingly.'
              )}
            </AlertDescription>
          </Alert>

          <FormField
            control={form.control}
            name='payload_log_setting.enabled'
            render={({ field }) => (
              <SettingsSwitchItem>
                <SettingsSwitchContent>
                  <FormLabel>{t('Enable Payload Logging')}</FormLabel>
                  <FormDescription>
                    {t(
                      'Both successful and failed relay requests are recorded. Changes take effect immediately.'
                    )}
                  </FormDescription>
                </SettingsSwitchContent>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </SettingsSwitchItem>
            )}
          />

          <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
            <FormField
              control={form.control}
              name='payload_log_setting.max_body_kb'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Max Body Size (KB)')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={1}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!enabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t(
                      'Captured request/response bodies are truncated beyond this size'
                    )}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='payload_log_setting.max_file_size_mb'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Max File Size (MB)')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={1}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!enabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t('Rotate the log file when it reaches this size')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='payload_log_setting.queue_size'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Write Queue Size')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={1}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!enabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t('Entries are dropped when the async queue is full')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='payload_log_setting.max_backups'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Max Backup Files')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={0}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!enabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t('Older rotated files beyond this count are deleted')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='payload_log_setting.max_age_days'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Max File Age (Days)')}</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={0}
                      step={1}
                      {...safeNumberFieldProps(field)}
                      disabled={!enabled}
                    />
                  </FormControl>
                  <FormDescription>
                    {t('Rotated files older than this are deleted')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='payload_log_setting.compress'
              render={({ field }) => (
                <SettingsSwitchItem>
                  <SettingsSwitchContent>
                    <FormLabel>{t('Compress Rotated Files')}</FormLabel>
                  </SettingsSwitchContent>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={!enabled}
                    />
                  </FormControl>
                </SettingsSwitchItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name='payload_log_setting.dir'
            render={({ field }) => (
              <FormItem className='max-w-md'>
                <FormLabel>{t('Log Directory')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('Leave empty to use the log directory')}
                    value={field.value ?? ''}
                    onChange={(event) => field.onChange(event.target.value)}
                    name={field.name}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    disabled={!enabled}
                  />
                </FormControl>
                <FormDescription>
                  {t(
                    'The payload log file relay-payload.log is written to this directory'
                  )}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </SettingsForm>
      </Form>

      <Separator />

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <h4 className='font-medium'>{t('View Payload Logs')}</h4>
          <p className='text-muted-foreground mt-1 text-xs'>
            {t(
              'Inspect the latest recorded request/response payloads, or watch them arrive in real time with live mode.'
            )}
          </p>
        </div>
        <Button
          type='button'
          variant='outline'
          onClick={() => setViewerOpen(true)}
        >
          {t('Open Log Viewer')}
        </Button>
      </div>

      <PayloadLogViewerDialog
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        loggingEnabled={enabled}
      />
    </SettingsSection>
  )
}
