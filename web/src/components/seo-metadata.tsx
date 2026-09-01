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
import { lazy, Suspense, useEffect } from 'react'

import { toIntlLocale } from '@/i18n/languages'
import { useInterfaceTranslation } from '@/i18n/use-interface-translation'
import { DEFAULT_SYSTEM_NAME } from '@/lib/constants'
import { documentSeoNeedsClientUpdate } from '@/lib/seo-bootstrap'
import {
  isEnglishMarketingPath,
  isLegalDocumentPath,
  isModelDetailSeoPath,
} from '@/lib/seo-routes'
import { useSystemConfigStore } from '@/stores/system-config-store'

const SeoMetadataUpdater = lazy(async () => {
  const module = await import('@/components/seo-metadata-updater')
  return { default: module.SeoMetadataUpdater }
})

export function SeoMetadata() {
  const location = useLocation()
  const { language } = useInterfaceTranslation()
  const systemName = useSystemConfigStore((state) => state.config.systemName)
  const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
  const routeOwnsSeo =
    isLegalDocumentPath(location.pathname) ||
    isModelDetailSeoPath(location.pathname)
  const clientSeoActive =
    !routeOwnsSeo && documentSeoNeedsClientUpdate(location.pathname, brand)

  useEffect(() => {
    const interfaceLanguage = toIntlLocale(language) || 'en'
    let routeSeoSource = 'server'
    if (routeOwnsSeo) {
      routeSeoSource = 'route'
    } else if (clientSeoActive) {
      routeSeoSource = 'client'
    }

    document.documentElement.dataset.routeSeo = routeSeoSource
    document.documentElement.lang = isEnglishMarketingPath(location.pathname)
      ? 'en'
      : interfaceLanguage
  }, [clientSeoActive, language, location.pathname, routeOwnsSeo])

  return clientSeoActive ? (
    <Suspense fallback={null}>
      <SeoMetadataUpdater />
    </Suspense>
  ) : null
}
