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
import { DEFAULT_SYSTEM_NAME } from '@/lib/constants'
import {
  SITE_LANGUAGE,
  SITE_ORGANIZATION_ALTERNATE_NAMES,
  SITE_ORGANIZATION_DESCRIPTION,
  SITE_ORGANIZATION_LOGO_HEIGHT,
  SITE_ORGANIZATION_LOGO_PATH,
  SITE_ORGANIZATION_LOGO_TYPE,
  SITE_ORGANIZATION_LOGO_WIDTH,
  SITE_ORIGIN,
  SITE_SOCIAL_PROFILE,
} from '@/lib/site-identity'

export const ORGANIZATION_LOGO_METADATA = {
  url: `${SITE_ORIGIN}${SITE_ORGANIZATION_LOGO_PATH}`,
  type: SITE_ORGANIZATION_LOGO_TYPE,
  width: SITE_ORGANIZATION_LOGO_WIDTH,
  height: SITE_ORGANIZATION_LOGO_HEIGHT,
} as const

export function createSiteStructuredData(systemName: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_ORIGIN}/#organization`,
        name: systemName,
        url: `${SITE_ORIGIN}/`,
        ...(systemName === DEFAULT_SYSTEM_NAME
          ? {
              logo: {
                '@type': 'ImageObject',
                url: ORGANIZATION_LOGO_METADATA.url,
                contentUrl: ORGANIZATION_LOGO_METADATA.url,
                width: ORGANIZATION_LOGO_METADATA.width,
                height: ORGANIZATION_LOGO_METADATA.height,
              },
              description: SITE_ORGANIZATION_DESCRIPTION,
              sameAs: [SITE_SOCIAL_PROFILE],
            }
          : {}),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_ORIGIN}/#website`,
        url: `${SITE_ORIGIN}/`,
        name: systemName,
        ...(systemName === DEFAULT_SYSTEM_NAME
          ? { alternateName: SITE_ORGANIZATION_ALTERNATE_NAMES }
          : {}),
        inLanguage: SITE_LANGUAGE,
        publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      },
    ],
  }
}
