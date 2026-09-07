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
import { I18nextProvider } from 'react-i18next'

import interfaceI18n from '@/i18n/config'
import { toIntlLocale } from '@/i18n/languages'
import { useInterfaceTranslation } from '@/i18n/use-interface-translation'

import type { TopNavLink } from '../types'
import { PublicHeader, type PublicHeaderProps } from './public-header'

type PublicLayoutProps = {
  children: React.ReactNode
  showMainContainer?: boolean
  navContent?: React.ReactNode
  headerProps?: Omit<PublicHeaderProps, 'navContent'>
  navLinks?: TopNavLink[]
  showThemeSwitch?: boolean
  showAuthButtons?: boolean
  showNotifications?: boolean
  logo?: React.ReactNode
  siteName?: string
}

export function PublicLayout(props: PublicLayoutProps) {
  const { t, language } = useInterfaceTranslation()
  const translationLanguage = props.headerProps?.translationLanguage
  const skipLabel = translationLanguage
    ? t('Skip to main content', { lng: translationLanguage })
    : t('Skip to main content')

  return (
    <div className='bg-background text-foreground relative min-h-svh overflow-x-clip'>
      <a
        href='#main-content'
        lang={toIntlLocale(translationLanguage || language)}
        onClick={(event) => {
          event.preventDefault()
          const mainContent =
            document.querySelector<HTMLElement>('#main-content')
          mainContent?.focus()
          mainContent?.scrollIntoView()
        }}
        className='bg-background text-foreground ring-ring sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-lg focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:shadow-lg focus:ring-2 focus:outline-none'
      >
        {skipLabel}
      </a>
      <I18nextProvider i18n={interfaceI18n}>
        <PublicHeader
          navContent={props.navContent}
          navLinks={props.navLinks}
          showThemeSwitch={props.showThemeSwitch}
          showAuthButtons={props.showAuthButtons}
          showNotifications={props.showNotifications}
          logo={props.logo}
          siteName={props.siteName}
          {...props.headerProps}
        />
      </I18nextProvider>

      {props.showMainContainer !== false ? (
        <main
          id='main-content'
          tabIndex={-1}
          className='container px-4 py-6 pt-20 outline-none md:px-4'
        >
          {props.children}
        </main>
      ) : (
        props.children
      )}
    </div>
  )
}
