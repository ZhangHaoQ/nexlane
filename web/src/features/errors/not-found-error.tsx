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
import { useNavigate, useRouter } from '@tanstack/react-router'

import { getErrorActionClassName } from '@/features/errors/error-action'
import { useInterfaceTranslation } from '@/i18n/use-interface-translation'

export function NotFoundError() {
  const { t } = useInterfaceTranslation()
  const navigate = useNavigate()
  const { history } = useRouter()
  return (
    <main id='main-content' tabIndex={-1} className='h-svh outline-none'>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-6'>
        <p aria-hidden='true' className='text-[7rem] leading-tight font-bold'>
          404
        </p>
        <h1 className='text-lg font-semibold'>{t('Oops! Page Not Found!')}</h1>
        <p className='text-muted-foreground text-center'>
          {t("It seems like the page you're looking for")} <br />
          {t('does not exist or might have been removed.')}
        </p>
        <div className='mt-6 flex flex-wrap justify-center gap-4'>
          <button
            type='button'
            className={getErrorActionClassName('outline')}
            onClick={() => history.go(-1)}
          >
            {t('Go Back')}
          </button>
          <button
            type='button'
            className={getErrorActionClassName('primary')}
            onClick={() => navigate({ to: '/' })}
          >
            {t('Back to Home')}
          </button>
        </div>
      </div>
    </main>
  )
}
