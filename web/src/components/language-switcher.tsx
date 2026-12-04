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
import { Globe } from 'lucide-react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import {
  HEADER_ICON_BUTTON_CLASS,
  HEADER_ICON_CLASS,
} from '@/components/layout/header-controls'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  INTERFACE_LANGUAGE_OPTIONS,
  normalizeInterfaceLanguage,
} from '@/i18n/languages'
import { setUserInterfaceLanguage } from '@/i18n/user-language-preference'
import { showErrorToast } from '@/lib/lazy-toast'

export function LanguageSwitcher(props: {
  translationLanguage?: string
  defaultOpen?: boolean
}) {
  const { i18n, t } = useTranslation()
  const currentLanguage = normalizeInterfaceLanguage(i18n.language)
  const changeLanguageLabel = props.translationLanguage
    ? t('Change language', { lng: props.translationLanguage })
    : t('Change language')
  const handleChangeLanguage = useCallback(
    async (code: string) => {
      try {
        await setUserInterfaceLanguage(code)
      } catch {
        void showErrorToast(t('Failed to update settings'))
      }
    },
    [t]
  )
  const handleLanguageValueChange = useCallback(
    (code: string) => {
      void handleChangeLanguage(code)
    },
    [handleChangeLanguage]
  )

  return (
    <DropdownMenu modal={false} defaultOpen={props.defaultOpen}>
      <DropdownMenuTrigger
        render={
          <Button
            variant='ghost'
            size='icon'
            className={HEADER_ICON_BUTTON_CLASS}
          />
        }
      >
        <Globe aria-hidden='true' className={HEADER_ICON_CLASS} />
        <span className='sr-only'>{changeLanguageLabel}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuRadioGroup
          value={currentLanguage}
          onValueChange={handleLanguageValueChange}
        >
          {INTERFACE_LANGUAGE_OPTIONS.map((lang) => (
            <DropdownMenuRadioItem
              key={lang.code}
              value={lang.code}
              closeOnClick
              className='min-h-11'
            >
              {lang.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
