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
import aboutStructuredContent from '@/lib/about-structured-content.json'
import {
  createCorePageStructuredData,
  type CorePageStructuredContent,
  type StructuredPageContent,
} from '@/lib/core-page-structured-data'
import { SITE_LANGUAGE } from '@/lib/site-identity'

export const ABOUT_STRUCTURED_CONTENT: CorePageStructuredContent =
  aboutStructuredContent

export function createAboutStructuredData(
  pageContent: StructuredPageContent = ABOUT_STRUCTURED_CONTENT.page,
  language = SITE_LANGUAGE
) {
  return createCorePageStructuredData({
    path: '/about',
    pageType: 'AboutPage',
    name: pageContent.name,
    description: pageContent.description,
    breadcrumbName: pageContent.breadcrumbName,
    pageLanguage: language,
  })
}

export const ABOUT_STRUCTURED_DATA = createAboutStructuredData()
