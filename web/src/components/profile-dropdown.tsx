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
import { useNavigate } from '@tanstack/react-router'
import {
  BookOpen,
  FileText,
  Gauge,
  KeyRound,
  LogOut,
  Settings,
  ShieldCheck,
  Wallet,
} from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { SignOutDialog } from '@/components/sign-out-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import useDialogState from '@/hooks/use-dialog'
import { useIsSidebarModuleVisible } from '@/hooks/use-sidebar-config'
import { useStatus } from '@/hooks/use-status'
import { useUserDisplay } from '@/hooks/use-user-display'
import { getUserAvatarFallback, getUserAvatarStyle } from '@/lib/avatar'
import { resolveDocsLink } from '@/lib/constants'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

const avatarFallbackClassName = 'font-semibold text-white'
const itemClassName =
  'h-10 gap-3 rounded-[10px] px-2.5 text-sm [&_svg]:text-muted-foreground focus:[&_svg]:text-foreground'

export function ProfileDropdown(props: { translationLanguage?: string }) {
  const { i18n, t } = useTranslation()
  const translate = props.translationLanguage
    ? i18n.getFixedT(props.translationLanguage)
    : t
  const navigate = useNavigate()
  const [open, setOpen] = useDialogState()
  const { status } = useStatus()
  const user = useAuthStore((state) => state.auth.user)
  const { displayName, roleLabel } = useUserDisplay(user)
  const isSuperAdmin = user?.role === ROLE.SUPER_ADMIN
  const isDashboardVisible = useIsSidebarModuleVisible('/dashboard')
  const isKeysVisible = useIsSidebarModuleVisible('/keys')
  const isLogsVisible = useIsSidebarModuleVisible('/usage-logs')
  const isWalletVisible = useIsSidebarModuleVisible('/wallet')
  const docsLink = resolveDocsLink(
    typeof status?.docs_link === 'string' ? status.docs_link : undefined
  )
  const avatarName = user?.username || displayName
  const avatarFallback = getUserAvatarFallback(avatarName)
  const avatarFallbackStyle = useMemo(
    () => getUserAvatarStyle(avatarName),
    [avatarName]
  )

  const openDocs = () => {
    if (/^https?:\/\//i.test(docsLink)) {
      window.open(docsLink, '_blank', 'noopener,noreferrer')
      return
    }
    navigate({ to: docsLink })
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={
            <Button
              variant='ghost'
              aria-label={translate('Account')}
              className='group/avatar relative size-10 rounded-full p-0 hover:bg-transparent sm:size-9'
            />
          }
        >
          <Avatar className='ring-offset-background group-hover/avatar:ring-border group-data-popup-open/avatar:ring-primary/40 size-8 ring-2 ring-transparent ring-offset-2 transition-shadow'>
            <AvatarFallback
              className={`${avatarFallbackClassName} text-xs font-semibold`}
              style={avatarFallbackStyle}
            >
              {avatarFallback}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align='end'
          sideOffset={10}
          className='w-68 rounded-2xl border-transparent p-1.5 shadow-[0_0_0_0.5px_var(--border),0_12px_32px_-8px_rgb(0_0_0/0.18)] dark:shadow-[0_0_0_0.5px_var(--border),0_16px_40px_-8px_rgb(0_0_0/0.6)]'
        >
          <div className='flex items-center gap-3 px-2.5 pt-2.5 pb-3'>
            <Avatar className='size-10'>
              <AvatarFallback
                className={`${avatarFallbackClassName} text-sm`}
                style={avatarFallbackStyle}
              >
                {avatarFallback}
              </AvatarFallback>
            </Avatar>
            <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
              <p className='text-foreground truncate text-[15px] leading-5 font-semibold'>
                {displayName}
              </p>
              <p className='text-muted-foreground truncate text-xs'>
                {roleLabel}
                {user?.group ? ` · ${String(user.group)}` : null}
              </p>
            </div>
            <Button
              variant='ghost'
              size='icon'
              aria-label={translate('Profile')}
              className='text-muted-foreground hover:text-foreground size-8 shrink-0 rounded-lg'
              onClick={() => navigate({ to: '/profile' })}
            >
              <Settings className='size-4' />
            </Button>
          </div>

          <DropdownMenuSeparator className='mx-1 my-1' />

          {isDashboardVisible && (
            <DropdownMenuItem
              className={itemClassName}
              onClick={() => navigate({ to: '/dashboard' })}
            >
              <Gauge />
              {translate('Overview')}
            </DropdownMenuItem>
          )}

          {isWalletVisible && (
            <DropdownMenuItem
              className={itemClassName}
              onClick={() => navigate({ to: '/wallet' })}
            >
              <Wallet />
              {translate('Wallet')}
            </DropdownMenuItem>
          )}

          {isKeysVisible && (
            <DropdownMenuItem
              className={itemClassName}
              onClick={() => navigate({ to: '/keys' })}
            >
              <KeyRound />
              {translate('API Keys')}
            </DropdownMenuItem>
          )}

          {isLogsVisible && (
            <DropdownMenuItem
              className={itemClassName}
              onClick={() => navigate({ to: '/usage-logs' })}
            >
              <FileText />
              {translate('Logs')}
            </DropdownMenuItem>
          )}

          <DropdownMenuItem
            className={itemClassName}
            onClick={() => navigate({ to: '/profile' })}
          >
            <Settings />
            {translate('Settings')}
          </DropdownMenuItem>

          {isSuperAdmin && (
            <DropdownMenuItem
              className={itemClassName}
              onClick={() =>
                navigate({
                  to: '/system-settings/site/$section',
                  params: { section: 'system-info' },
                })
              }
            >
              <ShieldCheck />
              {translate('System Settings')}
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator className='mx-1 my-1' />

          <DropdownMenuItem className={itemClassName} onClick={openDocs}>
            <BookOpen />
            {translate('Docs')}
          </DropdownMenuItem>

          <DropdownMenuSeparator className='mx-1 my-1' />

          <DropdownMenuItem
            className={itemClassName}
            onClick={() => setOpen(true)}
          >
            <LogOut />
            {translate('Sign out')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}
