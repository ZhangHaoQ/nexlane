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
import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { HEADER_ICON_BUTTON_CLASS } from '@/components/layout/header-controls'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useTheme } from '@/context/theme-provider'

export function ThemeSwitch(props: {
  translationLanguage?: string
  defaultOpen?: boolean
}) {
  const { t } = useTranslation()
  const { theme, setTheme } = useTheme()
  const translate = (key: string) =>
    props.translationLanguage
      ? t(key, { lng: props.translationLanguage })
      : t(key)
  const handleThemeChange = (nextTheme: 'light' | 'dark' | 'system') => {
    setTheme(nextTheme)
  }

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
        <Sun
          aria-hidden='true'
          className='size-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90'
        />
        <Moon
          aria-hidden='true'
          className='absolute size-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0'
        />
        <span className='sr-only'>{translate('Toggle theme')}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
          <DropdownMenuRadioItem
            value='light'
            closeOnClick
            className='min-h-11'
          >
            {translate('Light')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value='dark' closeOnClick className='min-h-11'>
            {translate('Dark')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem
            value='system'
            closeOnClick
            className='min-h-11'
          >
            {translate('System')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
