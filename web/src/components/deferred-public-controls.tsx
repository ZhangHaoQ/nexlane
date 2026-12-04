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
import { Bell, Globe, Moon, Sun } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { HEADER_ICON_BUTTON_CLASS } from '@/components/layout/header-controls'
import { getNotificationAccessibleLabel } from '@/components/notification-accessibility'
import type { NotificationPopoverProps } from '@/components/notification-popover'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const LanguageSwitcher = lazy(() =>
  import('@/components/language-switcher').then((module) => ({
    default: module.LanguageSwitcher,
  }))
)

const ThemeSwitch = lazy(() =>
  import('@/components/theme-switch').then((module) => ({
    default: module.ThemeSwitch,
  }))
)

const NotificationPopover = lazy(() =>
  import('@/components/notification-popover').then((module) => ({
    default: module.NotificationPopover,
  }))
)

interface DeferredPublicControlProps {
  translationLanguage?: string
}

function LanguageTrigger({
  label,
  loading = false,
  onClick,
}: {
  label: string
  loading?: boolean
  onClick: () => void
}) {
  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      className={HEADER_ICON_BUTTON_CLASS}
      aria-label={label}
      aria-busy={loading || undefined}
      aria-haspopup='menu'
      aria-expanded={loading}
      onClick={onClick}
    >
      <Globe aria-hidden='true' className='size-4' />
    </Button>
  )
}

function ThemeTrigger({
  label,
  loading = false,
  onClick,
}: {
  label: string
  loading?: boolean
  onClick: () => void
}) {
  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      className={HEADER_ICON_BUTTON_CLASS}
      aria-label={label}
      aria-busy={loading || undefined}
      aria-haspopup='menu'
      aria-expanded={loading}
      onClick={onClick}
    >
      <Sun
        aria-hidden='true'
        className='size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90'
      />
      <Moon
        aria-hidden='true'
        className='absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0'
      />
    </Button>
  )
}

function NotificationTrigger({
  label,
  loading = false,
  onClick,
  unreadCount,
}: {
  label: string
  loading?: boolean
  onClick: () => void
  unreadCount: number
}) {
  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      className={cn('relative', HEADER_ICON_BUTTON_CLASS)}
      aria-label={label}
      aria-busy={loading || undefined}
      aria-haspopup='dialog'
      aria-expanded={loading}
      onClick={onClick}
    >
      <Bell aria-hidden='true' className='size-4' />
      {unreadCount > 0 ? (
        <Badge
          aria-hidden='true'
          variant='destructive'
          className='absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center px-1 text-[10px] font-semibold tabular-nums'
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      ) : null}
    </Button>
  )
}

export function DeferredPublicLanguageSwitcher({
  translationLanguage,
}: DeferredPublicControlProps) {
  const [requested, setRequested] = useState(false)
  const { t } = useTranslation()
  const label = translationLanguage
    ? t('Change language', { lng: translationLanguage })
    : t('Change language')

  if (!requested) {
    return <LanguageTrigger label={label} onClick={() => setRequested(true)} />
  }

  return (
    <Suspense
      fallback={<LanguageTrigger label={label} loading onClick={() => {}} />}
    >
      <LanguageSwitcher defaultOpen translationLanguage={translationLanguage} />
    </Suspense>
  )
}

export function DeferredPublicThemeSwitch({
  translationLanguage,
}: DeferredPublicControlProps) {
  const [requested, setRequested] = useState(false)
  const { t } = useTranslation()
  const label = translationLanguage
    ? t('Toggle theme', { lng: translationLanguage })
    : t('Toggle theme')

  if (!requested) {
    return <ThemeTrigger label={label} onClick={() => setRequested(true)} />
  }

  return (
    <Suspense
      fallback={<ThemeTrigger label={label} loading onClick={() => {}} />}
    >
      <ThemeSwitch defaultOpen translationLanguage={translationLanguage} />
    </Suspense>
  )
}

export function DeferredPublicNotificationPopover(
  props: NotificationPopoverProps
) {
  const [requested, setRequested] = useState(false)
  const { t } = useTranslation()
  const label = props.translationLanguage
    ? t('Notifications', { lng: props.translationLanguage })
    : t('Notifications')
  const unreadLabel = props.translationLanguage
    ? t('Unread notifications: {{count}}', {
        count: props.unreadCount,
        lng: props.translationLanguage,
      })
    : t('Unread notifications: {{count}}', { count: props.unreadCount })
  const accessibleLabel = getNotificationAccessibleLabel(
    label,
    unreadLabel,
    props.unreadCount
  )
  const requestPopover = () => {
    setRequested(true)
    props.onOpenChange(true)
  }

  if (!requested) {
    return (
      <NotificationTrigger
        label={accessibleLabel}
        onClick={requestPopover}
        unreadCount={props.unreadCount}
      />
    )
  }

  return (
    <Suspense
      fallback={
        <NotificationTrigger
          label={accessibleLabel}
          loading
          onClick={() => {}}
          unreadCount={props.unreadCount}
        />
      }
    >
      <NotificationPopover {...props} />
    </Suspense>
  )
}
