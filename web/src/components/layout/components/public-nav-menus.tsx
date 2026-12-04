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
import { Link, useLocation } from '@tanstack/react-router'

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import type { TopNavMenu, TopNavMenuItem } from '@/hooks/use-top-nav-links'
import { cn } from '@/lib/utils'

const TRIGGER_CLASS =
  'text-muted-foreground hover:text-foreground data-active:text-foreground data-popup-open:text-foreground h-9 bg-transparent px-3.5 text-sm font-medium hover:bg-transparent focus:bg-transparent data-popup-open:bg-transparent data-open:bg-transparent'

function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Centered header menus; each opens a panel of described links. */
export function PublicNavMenus(props: {
  menus: TopNavMenu[]
  className?: string
}) {
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <NavigationMenu align='center' className={props.className}>
      <NavigationMenuList className='gap-1'>
        {props.menus.map((menu) => {
          if (menu.href) {
            return (
              <NavigationMenuItem key={menu.id}>
                <NavigationMenuLink
                  render={<Link to={menu.href} />}
                  data-active={isCurrent(pathname, menu.href) || undefined}
                  className={cn(TRIGGER_CLASS, 'rounded-lg')}
                >
                  {menu.title}
                </NavigationMenuLink>
              </NavigationMenuItem>
            )
          }
          const active = menu.columns.some((column) =>
            column.items.some(
              (item) => !item.external && isCurrent(pathname, item.href)
            )
          )
          return (
            <NavigationMenuItem key={menu.id}>
              <NavigationMenuTrigger
                data-active={active || undefined}
                className={TRIGGER_CLASS}
              >
                {menu.title}
              </NavigationMenuTrigger>
              <NavigationMenuContent className='p-3'>
                <div
                  className={cn(
                    'grid gap-x-2',
                    menu.columns.length > 1
                      ? 'w-[42rem] grid-cols-2'
                      : 'w-[22rem] grid-cols-1'
                  )}
                >
                  {menu.columns.map((column, index) => (
                    <div
                      key={column.title ?? index}
                      className='flex flex-col gap-0.5'
                    >
                      {column.title ? (
                        <p className='text-muted-foreground px-4 pt-1 pb-2 text-xs'>
                          {column.title}
                        </p>
                      ) : null}
                      {column.items.map((item) => (
                        <MenuEntry key={item.href} item={item} />
                      ))}
                    </div>
                  ))}
                </div>
              </NavigationMenuContent>
            </NavigationMenuItem>
          )
        })}
      </NavigationMenuList>
    </NavigationMenu>
  )
}

function MenuEntry(props: { item: TopNavMenuItem }) {
  const { item } = props
  const body = (
    <>
      <item.icon
        aria-hidden='true'
        className='text-muted-foreground mt-0.5 size-4 shrink-0'
      />
      <span className='flex min-w-0 flex-col gap-0.5'>
        <span className='text-foreground text-sm font-medium'>
          {item.title}
        </span>
        <span className='text-muted-foreground text-xs leading-5'>
          {item.description}
        </span>
      </span>
    </>
  )
  const className = 'items-start gap-3 rounded-lg px-4 py-3'

  if (item.external) {
    const isMail = item.href.startsWith('mailto:')
    return (
      <NavigationMenuLink
        href={item.href}
        target={isMail ? undefined : '_blank'}
        rel={isMail ? undefined : 'noopener noreferrer'}
        className={className}
      >
        {body}
      </NavigationMenuLink>
    )
  }
  return (
    <NavigationMenuLink render={<Link to={item.href} />} className={className}>
      {body}
    </NavigationMenuLink>
  )
}
