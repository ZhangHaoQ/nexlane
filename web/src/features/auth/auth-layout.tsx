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
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'

type AuthLayoutProps = {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const { systemName, logo, loading } = useSystemConfig()

  return (
    <div className='bg-background relative grid h-svh max-w-none'>
      {/* Subtle dot pattern — extremely restrained */}
      <div
        className='pointer-events-none absolute inset-0 opacity-[0.015] dark:opacity-[0.025]'
        style={{
          backgroundImage: `radial-gradient(circle, var(--foreground) 0.5px, transparent 0.5px)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Logo */}
      <Link
        to='/'
        className='absolute top-6 left-6 z-10 flex items-center gap-2 transition-opacity hover:opacity-70'
      >
        <div className='relative h-7 w-7 overflow-hidden rounded-md'>
          {loading ? (
            <Skeleton className='absolute inset-0' />
          ) : (
            <img
              src={logo}
              alt={t('Logo')}
              className='h-7 w-7 rounded-md object-cover'
            />
          )}
        </div>
        {loading ? (
          <Skeleton className='h-5 w-20 rounded-sm' />
        ) : (
          <span className='text-[13px] font-semibold tracking-tight'>
            {systemName}
          </span>
        )}
      </Link>

      {/* Main content */}
      <div className='relative z-10 container flex items-center justify-center'>
        <div className='mx-auto w-full max-w-[360px] px-4'>{children}</div>
      </div>
    </div>
  )
}
