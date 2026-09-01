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
import { useEffect } from 'react'

import { DEFAULT_SYSTEM_NAME } from '@/lib/constants'
import { applySeoMetadataToDocument } from '@/lib/document-seo'
import { resolveSeoMetadata } from '@/lib/seo'
import { isLegalDocumentPath, isModelDetailSeoPath } from '@/lib/seo-routes'
import { useSystemConfigStore } from '@/stores/system-config-store'

export function SeoMetadataUpdater() {
  const location = useLocation()
  const systemName = useSystemConfigStore((state) => state.config.systemName)

  useEffect(() => {
    if (
      isLegalDocumentPath(location.pathname) ||
      isModelDetailSeoPath(location.pathname)
    ) {
      return
    }

    const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
    const metadata = resolveSeoMetadata(location.pathname, brand)
    applySeoMetadataToDocument(metadata, brand, {
      includeSiteStructuredData: location.pathname === '/',
    })
  }, [location.pathname, systemName])

  return null
}
