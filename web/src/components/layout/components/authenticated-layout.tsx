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
import { useLocation } from '@tanstack/react-router'

import { AnimatedOutlet } from '@/components/page-transition'
import { SkipToMain } from '@/components/skip-to-main'
import { SearchProvider } from '@/context/search-provider'

import { ConsoleSidebar } from './console-sidebar'
import { PublicHeader } from './public-header'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

/** Full-height tools keep the sidebar as an icon rail to leave room. */
const RAIL_PATH_PREFIXES = ['/playground', '/chat']

/**
 * Console shell: the shared site header, a console sidebar on the page
 * background, and every page inside one raised panel. Pages own their
 * secondary navigation (tabs, settings lists).
 */
export function AuthenticatedLayout(props: AuthenticatedLayoutProps) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const collapsed = RAIL_PATH_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  )

  return (
    <SearchProvider>
      <div className='bg-background text-foreground flex h-svh min-h-0 flex-col'>
        <SkipToMain />
        <PublicHeader showSearch showConfigDrawer seamless />
        {/* The shared header is fixed; this keeps content below it. */}
        <div
          aria-hidden='true'
          className='h-[var(--app-header-height,3.5rem)] shrink-0'
        />
        <div className='flex min-h-0 flex-1'>
          <ConsoleSidebar collapsed={collapsed} className='hidden lg:flex' />
          <div className='flex min-h-0 min-w-0 flex-1 flex-col lg:pt-3 lg:pr-4 lg:pb-4 lg:pl-1'>
            <div
              id='content'
              className='bg-card @container/content flex min-h-0 flex-1 flex-col overflow-hidden lg:rounded-[18px] lg:shadow-[0_0_0_0.5px_var(--border),0_1px_3px_rgb(0_0_0/0.04)]'
            >
              {props.children ?? <AnimatedOutlet />}
            </div>
          </div>
        </div>
      </div>
    </SearchProvider>
  )
}
