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
import { Languages } from 'lucide-react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { changeInterfaceLanguage } from '@/i18n/config'
import {
  INTERFACE_LANGUAGE_OPTIONS,
  normalizeInterfaceLanguage,
} from '@/i18n/languages'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth-store'

export function LanguageSwitcher(props: {
  translationLanguage?: string
  defaultOpen?: boolean
}) {
  const { i18n, t } = useTranslation()
  const user = useAuthStore((s) => s.auth.user)
  const currentLanguage = normalizeInterfaceLanguage(i18n.language)
  const changeLanguageLabel = props.translationLanguage
    ? t('Change language', { lng: props.translationLanguage })
    : t('Change language')
  const handleChangeLanguage = useCallback(
    async (code: string) => {
      try {
        await changeInterfaceLanguage(code)
        if (user) {
          await api.put('/api/user/self', { language: code })
        }
      } catch {
        // Loading a language is best-effort. Keep the current interface intact
        // if the translation chunk or preference request is unavailable.
      }
    },
    [user]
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
        render={<Button variant='ghost' size='icon' className='size-11' />}
      >
        <Languages aria-hidden='true' className='size-[1.2rem]' />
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
