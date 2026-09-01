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
import { resolveLegalSeoMetadata, type LegalDocumentPath } from '@/lib/seo'
import { SITE_LANGUAGE, SITE_ORIGIN } from '@/lib/site-identity'

export function createLegalStructuredData(
  pathname: LegalDocumentPath,
  systemName = DEFAULT_SYSTEM_NAME
) {
  const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
  const metadata = resolveLegalSeoMetadata(pathname, true, brand)
  const titleSuffix = ` | ${brand}`
  const name = metadata.title.endsWith(titleSuffix)
    ? metadata.title.slice(0, -titleSuffix.length)
    : metadata.title

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${metadata.canonical}#webpage`,
        url: metadata.canonical,
        name,
        description: metadata.description,
        inLanguage: SITE_LANGUAGE,
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        breadcrumb: { '@id': `${metadata.canonical}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${metadata.canonical}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: brand,
            item: `${SITE_ORIGIN}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name,
            item: metadata.canonical,
          },
        ],
      },
    ],
  }
}
