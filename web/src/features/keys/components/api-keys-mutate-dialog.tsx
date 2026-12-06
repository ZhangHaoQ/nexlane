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
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, KeyRound } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm, type SubmitErrorHandler } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { DateTimePicker } from '@/components/datetime-picker'
import { Dialog } from '@/components/dialog'
import { MultiSelect } from '@/components/multi-select'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useStatus } from '@/hooks/use-status'
import { getUserModels, getUserGroups } from '@/lib/api'
import { getCurrencyDisplay, getCurrencyLabel } from '@/lib/currency'
import dayjs from '@/lib/dayjs'
import { getModelDisplayNames } from '@/lib/model-display-name'
import { ModelIcon } from '@/components/model-icon'
import { cn } from '@/lib/utils'

import {
  createApiKey,
  updateApiKey,
  getApiKey,
  getTokenAutoGroups,
} from '../api'
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../constants'
import {
  getApiKeyFormSchema,
  type ApiKeyFormValues,
  getApiKeyFormDefaultValues,
  transformFormDataToPayload,
  transformApiKeyToFormDefaults,
} from '../lib'
import type { ApiKey } from '../types'
import {
  ApiKeyGroupCombobox,
  type ApiKeyGroupOption,
} from './api-key-group-combobox'
import { ApiKeySegmentedChoice } from './api-key-segmented-choice'
import { useApiKeys } from './api-keys-provider'
import { AutoGroupOrderEditor } from './auto-group-order-editor'

type ExpiryChoice = 'never' | 'hour' | 'day' | 'month' | 'custom'

const API_KEY_FORM_ID = 'api-key-form'

type ApiKeysMutateDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow?: ApiKey
}

export function ApiKeysMutateDialog({
  open,
  onOpenChange,
  currentRow,
}: ApiKeysMutateDialogProps) {
  const { t } = useTranslation()
  const isUpdate = !!currentRow
  const currentRowId = currentRow?.id
  const { triggerRefresh } = useApiKeys()
  const { status, loading: statusLoading } = useStatus()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [expiryChoice, setExpiryChoice] = useState<ExpiryChoice>('never')
  const [initializedTarget, setInitializedTarget] = useState<string | null>(
    null
  )
  const defaultUseAutoGroup = status?.default_use_auto_group === true

  // Fetch models
  const { data: modelsData } = useQuery({
    queryKey: ['user-models'],
    queryFn: getUserModels,
    enabled: open,
    staleTime: 0,
  })

  // Fetch groups
  const {
    data: groupsData,
    isFetched: groupsFetched,
    isFetching: groupsFetching,
  } = useQuery({
    queryKey: ['user-groups'],
    queryFn: getUserGroups,
    enabled: open,
    staleTime: 0,
  })

  const {
    data: apiKeyData,
    isFetched: apiKeyFetched,
    isFetching: apiKeyFetching,
  } = useQuery({
    queryKey: ['api-key', currentRowId],
    queryFn: () => getApiKey(currentRowId ?? 0),
    enabled: open && isUpdate && currentRowId !== undefined,
    staleTime: 0,
  })

  const {
    data: autoGroupsData,
    isFetched: autoGroupsFetched,
    isFetching: autoGroupsFetching,
  } = useQuery({
    queryKey: ['token-auto-groups'],
    queryFn: getTokenAutoGroups,
    enabled: open,
    staleTime: 0,
  })

  const modelOptions = useMemo(() => {
    const models = modelsData?.data ?? []
    const names = getModelDisplayNames(models)
    return models.map((m) => ({
      label: names.get(m) ?? m,
      value: m,
      icon: <ModelIcon model={m} size={16} />,
    }))
  }, [modelsData?.data])
  const groups = useMemo<ApiKeyGroupOption[]>(
    () =>
      Object.entries(groupsData?.data || {}).map(([key, info]) => ({
        value: key,
        label: key,
        desc: info.desc || key,
        ratio: info.ratio,
      })),
    [groupsData]
  )
  const backendHasAuto = groups.some((g) => g.value === 'auto')
  const availableAutoGroupNames = useMemo(
    () => groups.filter((group) => group.value !== 'auto').map((g) => g.value),
    [groups]
  )
  const globalAutoGroups = useMemo(() => {
    const available = new Set(availableAutoGroupNames)
    return (autoGroupsData?.data?.groups || []).filter((group) =>
      available.has(group)
    )
  }, [autoGroupsData, availableAutoGroupNames])
  const globalAutoGroupOptions = useMemo(() => {
    const groupsByValue = new Map(groups.map((group) => [group.value, group]))
    return globalAutoGroups.flatMap((group) => {
      const option = groupsByValue.get(group)
      return option ? [option] : []
    })
  }, [globalAutoGroups, groups])
  const maxAutoGroups =
    Number.isInteger(autoGroupsData?.data?.max_count) &&
    Number(autoGroupsData?.data?.max_count) > 0
      ? Number(autoGroupsData?.data?.max_count)
      : 5
  const schema = useMemo(
    () => getApiKeyFormSchema(t, maxAutoGroups),
    [t, maxAutoGroups]
  )

  const form = useForm<ApiKeyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: getApiKeyFormDefaultValues(defaultUseAutoGroup),
  })

  // Load existing data when updating
  useEffect(() => {
    if (!open) {
      setInitializedTarget(null)
      return
    }
    if (
      !groupsFetched ||
      groupsFetching ||
      !autoGroupsFetched ||
      autoGroupsFetching
    ) {
      return
    }
    if (isUpdate && (!apiKeyFetched || apiKeyFetching)) return
    if (!isUpdate && statusLoading) return

    const target = isUpdate && currentRow ? `update:${currentRow.id}` : 'create'
    if (initializedTarget === target) return
    if (isUpdate && currentRow) {
      if (apiKeyData?.success && apiKeyData.data) {
        form.reset(
          transformApiKeyToFormDefaults(
            apiKeyData.data,
            availableAutoGroupNames,
            maxAutoGroups
          )
        )
        setExpiryChoice(form.getValues('expired_time') ? 'custom' : 'never')
        setInitializedTarget(target)
      }
    } else {
      form.reset(
        getApiKeyFormDefaultValues(defaultUseAutoGroup && backendHasAuto)
      )
      setExpiryChoice('never')
      setInitializedTarget(target)
    }
  }, [
    open,
    isUpdate,
    currentRow,
    form,
    defaultUseAutoGroup,
    statusLoading,
    backendHasAuto,
    groupsFetched,
    groupsFetching,
    autoGroupsFetched,
    autoGroupsFetching,
    apiKeyData,
    apiKeyFetched,
    apiKeyFetching,
    availableAutoGroupNames,
    maxAutoGroups,
    initializedTarget,
  ])

  const formTarget =
    isUpdate && currentRow ? `update:${currentRow.id}` : 'create'
  const isFormInitialized = initializedTarget === formTarget
  const selectedGroup = form.watch('group')

  // Correct group after groups load: if the form value is not in available groups, fall back
  useEffect(() => {
    if (groups.length === 0) return
    const currentGroup = selectedGroup
    if (currentGroup && !groups.some((g) => g.value === currentGroup)) {
      const fallback =
        groups.find((g) => g.value === 'default')?.value ??
        groups[0]?.value ??
        ''
      form.setValue('group', fallback)
      if (currentGroup === 'auto') {
        form.setValue('auto_groups', [])
        form.setValue('auto_groups_mode', 'inherit')
        form.setValue('cross_group_retry', false)
      }
    }
  }, [groups, form, selectedGroup])

  const onSubmit = async (data: ApiKeyFormValues) => {
    setIsSubmitting(true)
    try {
      const basePayload = transformFormDataToPayload(data)

      if (isUpdate && currentRow) {
        const result = await updateApiKey({
          ...basePayload,
          id: currentRow.id,
        })
        if (result.success) {
          toast.success(t(SUCCESS_MESSAGES.API_KEY_UPDATED))
          onOpenChange(false)
          triggerRefresh()
        } else {
          toast.error(result.message || t(ERROR_MESSAGES.UPDATE_FAILED))
        }
      } else {
        // Create mode - handle batch creation
        const count = data.tokenCount || 1
        let successCount = 0

        for (let i = 0; i < count; i++) {
          const result = await createApiKey({
            ...basePayload,
            name:
              i === 0 && data.name
                ? data.name
                : `${data.name || 'default'}-${Math.random().toString(36).slice(2, 8)}`,
          })
          if (result.success) {
            successCount++
          } else {
            toast.error(result.message || t(ERROR_MESSAGES.CREATE_FAILED))
            break
          }
        }

        if (successCount > 0) {
          toast.success(
            t('Successfully created {{count}} API Key(s)', {
              count: successCount,
            })
          )
          onOpenChange(false)
          triggerRefresh()
        }
      }
    } catch {
      toast.error(t(ERROR_MESSAGES.UNEXPECTED))
    } finally {
      setIsSubmitting(false)
    }
  }

  const onInvalid: SubmitErrorHandler<ApiKeyFormValues> = () => {
    toast.error(t('Please fix the highlighted fields before saving'))
  }

  const handleExpiryChoice = (choice: ExpiryChoice) => {
    setExpiryChoice(choice)
    if (choice === 'never') {
      form.setValue('expired_time', undefined, { shouldDirty: true })
      return
    }
    if (choice === 'custom') {
      if (!form.getValues('expired_time')) {
        form.setValue('expired_time', dayjs().add(1, 'month').toDate(), {
          shouldDirty: true,
        })
      }
      return
    }
    form.setValue('expired_time', dayjs().add(1, choice).toDate(), {
      shouldDirty: true,
    })
  }

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen)
    if (!nextOpen) form.reset()
  }

  const { meta: currencyMeta } = getCurrencyDisplay()
  const currencyLabel = getCurrencyLabel()
  const tokensOnly = currencyMeta.kind === 'tokens'
  const quotaUnit = tokensOnly ? t('tokens') : currencyLabel
  const autoGroupsMode = form.watch('auto_groups_mode')
  const unlimitedQuota = form.watch('unlimited_quota')
  const expiredTime = form.watch('expired_time')
  const remainQuota = form.watch('remain_quota_dollars')
  const tokenCount = form.watch('tokenCount')

  const expirySummary = expiredTime
    ? t('Expires {{date}}', {
        date: dayjs(expiredTime).format('YYYY-MM-DD HH:mm'),
      })
    : t('Never expires')
  const quotaSummary = unlimitedQuota
    ? t('Unlimited quota')
    : t('Limit {{amount}}', { amount: `${remainQuota || 0} ${quotaUnit}` })
  const summary = [selectedGroup, expirySummary, quotaSummary]
    .filter(Boolean)
    .join(' · ')

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title={
        <span className='flex items-center gap-3'>
          <span className='bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl'>
            <KeyRound className='size-4' aria-hidden='true' />
          </span>
          {isUpdate ? t('Update API Key') : t('Create API Key')}
        </span>
      }
      description={
        isUpdate
          ? t('Update the API key by providing necessary info.')
          : t('Add a new API key by providing necessary info.')
      }
      descriptionClassName='ps-12'
      contentClassName='sm:max-w-[560px]'
      bodyClassName='px-1'
      footerClassName='bg-muted/30 border-t sm:items-center sm:justify-between'
      footer={
        <>
          <p
            className='text-muted-foreground hidden min-w-0 truncate text-xs sm:block'
            title={summary}
          >
            {summary}
          </p>
          <div className='flex flex-col-reverse gap-2 sm:flex-row'>
            <Button
              type='button'
              variant='outline'
              onClick={() => handleOpenChange(false)}
            >
              {t('Cancel')}
            </Button>
            <Button
              type='submit'
              form={API_KEY_FORM_ID}
              disabled={!isFormInitialized || isSubmitting}
            >
              {isSubmitting && t('Saving...')}
              {!isSubmitting &&
                (isUpdate ? t('Save changes') : t('Create key'))}
            </Button>
          </div>
        </>
      }
    >
      <Form {...form}>
        <form
          id={API_KEY_FORM_ID}
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          aria-busy={!isFormInitialized}
          inert={!isFormInitialized || isSubmitting ? true : undefined}
          className='flex flex-col gap-5'
        >
          <div
            className={cn(
              'grid gap-4',
              !isUpdate && 'sm:grid-cols-[minmax(0,1fr)_6.5rem]'
            )}
          >
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('Name')}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      autoFocus
                      placeholder={t('e.g. production-server')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isUpdate && (
              <FormField
                control={form.control}
                name='tokenCount'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('Quantity')}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type='number'
                        min='1'
                        onChange={(e) =>
                          field.onChange(
                            Number.parseInt(e.target.value, 10) || 1
                          )
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {!isUpdate && (tokenCount ?? 1) > 1 && (
              <p className='text-muted-foreground -mt-2 text-xs sm:col-span-2'>
                {t(
                  'Create multiple API keys at once (random suffix will be added to names)'
                )}
              </p>
            )}
          </div>

          <FormField
            control={form.control}
            name='group'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('Group')}</FormLabel>
                <FormControl>
                  <ApiKeyGroupCombobox
                    options={groups}
                    value={field.value}
                    onValueChange={(group) => {
                      field.onChange(group)
                      form.setValue('cross_group_retry', group === 'auto', {
                        shouldDirty: true,
                      })
                    }}
                    placeholder={t('Select a group')}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {selectedGroup === 'auto' && (
            <div className='bg-muted/30 flex flex-col gap-4 rounded-xl border p-4'>
              <FormField
                control={form.control}
                name='auto_groups'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('Auto group order')}</FormLabel>
                    <FormDescription>
                      {t('Choose and order the groups this API key will try.')}
                    </FormDescription>
                    <FormControl>
                      <AutoGroupOrderEditor
                        value={field.value}
                        mode={autoGroupsMode}
                        options={groups}
                        globalOptions={globalAutoGroupOptions}
                        maxCount={maxAutoGroups}
                        onChange={(value) => {
                          form.setValue('auto_groups_mode', value.mode, {
                            shouldDirty: true,
                            shouldValidate: false,
                          })
                          form.setValue(
                            'auto_groups',
                            value.groups.slice(0, maxAutoGroups),
                            { shouldDirty: true, shouldValidate: true }
                          )
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='cross_group_retry'
                render={({ field }) => (
                  <FormItem className='flex items-center justify-between gap-4'>
                    <div className='flex flex-col gap-0.5'>
                      <FormLabel className='text-sm'>
                        {t('Cross-group retry')}
                      </FormLabel>
                      <FormDescription className='text-xs'>
                        {t(
                          'When enabled, if channels in the current group fail, it will try channels in the next group in order.'
                        )}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={!!field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          )}

          <FormField
            control={form.control}
            name='expired_time'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('Expiration Time')}</FormLabel>
                <ApiKeySegmentedChoice
                  label={t('Expiration Time')}
                  value={expiryChoice}
                  onChange={handleExpiryChoice}
                  options={[
                    { value: 'never', label: t('Never') },
                    { value: 'hour', label: t('1 Hour') },
                    { value: 'day', label: t('1 Day') },
                    { value: 'month', label: t('1 Month') },
                    { value: 'custom', label: t('Custom') },
                  ]}
                />
                {expiryChoice === 'custom' && (
                  <FormControl>
                    <DateTimePicker
                      value={field.value}
                      onChange={(date) => {
                        field.onChange(date)
                        if (!date) setExpiryChoice('never')
                      }}
                      placeholder={t('Never expires')}
                      className='min-w-0'
                    />
                  </FormControl>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='unlimited_quota'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('Quota')}</FormLabel>
                <ApiKeySegmentedChoice
                  label={t('Quota')}
                  value={field.value ? 'unlimited' : 'limited'}
                  onChange={(choice) => field.onChange(choice === 'unlimited')}
                  options={[
                    { value: 'unlimited', label: t('Unlimited') },
                    { value: 'limited', label: t('Set limit') },
                  ]}
                />
                <FormMessage />
              </FormItem>
            )}
          />

          {!unlimitedQuota && (
            <FormField
              control={form.control}
              name='remain_quota_dollars'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='sr-only'>
                    {t('Quota ({{currency}})', { currency: quotaUnit })}
                  </FormLabel>
                  <div className='relative'>
                    <FormControl>
                      <Input
                        {...field}
                        type='number'
                        step={tokensOnly ? 1 : 0.01}
                        className='pe-16'
                        placeholder={t('How much this key may spend')}
                        onChange={(e) =>
                          field.onChange(Number.parseFloat(e.target.value) || 0)
                        }
                      />
                    </FormControl>
                    <span className='text-muted-foreground pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs font-medium'>
                      {quotaUnit}
                    </span>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <Collapsible
            open={advancedOpen}
            onOpenChange={setAdvancedOpen}
            className='border-t pt-1'
          >
            <CollapsibleTrigger
              render={
                <button
                  type='button'
                  className='text-muted-foreground hover:text-foreground flex w-full items-center justify-between py-2 text-sm font-medium transition-colors'
                />
              }
            >
              {t('Advanced Settings')}
              <ChevronDown
                aria-hidden='true'
                className={cn(
                  'size-4 shrink-0 transition-transform',
                  advancedOpen && 'rotate-180'
                )}
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className='flex flex-col gap-4 pt-2'>
                <FormField
                  control={form.control}
                  name='model_limits'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('Model Limits')}</FormLabel>
                      <FormControl>
                        <MultiSelect
                          options={modelOptions}
                          selected={field.value}
                          onChange={field.onChange}
                          placeholder={t('Select models (empty for allow all)')}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='allow_ips'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('IP Whitelist (supports CIDR)')}</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          className='min-h-20 resize-none'
                          placeholder={t(
                            'One IP per line (empty for no restriction)'
                          )}
                          rows={3}
                        />
                      </FormControl>
                      <FormDescription>
                        {t(
                          'Do not over-trust this feature. IP may be spoofed. Please use with nginx, CDN and other gateways.'
                        )}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </form>
      </Form>
    </Dialog>
  )
}
