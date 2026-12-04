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
import { useTranslation } from 'react-i18next'

import { useAuthStore } from '@/stores/auth-store'

/** Avatar, a time-of-day greeting and the account's group. */
export function OverviewGreeting() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.auth.user)
  const name = user?.display_name || user?.username || ''
  const hour = new Date().getHours()
  let greeting = t('Good evening, {{name}}', { name })
  if (hour >= 5 && hour < 12) {
    greeting = t('Good morning, {{name}}', { name })
  } else if (hour >= 12 && hour < 18) {
    greeting = t('Good afternoon, {{name}}', { name })
  }

  return (
    <span className='flex min-w-0 items-center gap-3.5'>
      <span
        aria-hidden='true'
        className='bg-primary text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-full text-lg font-semibold uppercase'
      >
        {name.slice(0, 1) || '?'}
      </span>
      <span className='flex min-w-0 flex-col'>
        <span className='truncate text-2xl leading-tight'>{greeting}</span>
        {user?.group ? (
          <span className='text-muted-foreground mt-0.5 text-xs font-normal tracking-normal'>
            {t('Group')} · {user.group}
          </span>
        ) : null}
      </span>
    </span>
  )
}
