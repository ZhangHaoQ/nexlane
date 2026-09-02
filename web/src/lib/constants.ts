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
/**
 * Application-wide constants
 */
import { SITE_BRAND, SITE_ORGANIZATION_LOGO_PATH } from '@/lib/site-identity'

// System Configuration Defaults
export const DEFAULT_SYSTEM_NAME = SITE_BRAND
export const DEFAULT_LOGO = '/lakelm-interface-logo.png'
export const ORGANIZATION_LOGO = SITE_ORGANIZATION_LOGO_PATH

// Migrate browser caches created before the LakeLM branding layer was added.
export const LEGACY_DEFAULT_SYSTEM_NAME = 'New API'
export const LEGACY_LAKELM_SYSTEM_NAME = 'LakeLM API'
export const LEGACY_DEFAULT_LOGO = '/logo.png'
export const PREVIOUS_DEFAULT_LOGO = '/lakelm-logo.png'
export const LEGACY_LAKELM_LOGO =
  'https://pbs.twimg.com/media/HPBd3H0bUAA_upA?format=jpg&name=900x900'
export const LEGACY_DEFAULT_DOCS_LINK = 'https://docs.newapi.pro'
export const DEFAULT_DOCS_LINK = '/docs'

export function resolveSystemName(value?: string): string {
  const name = value?.trim()
  if (
    !name ||
    name === LEGACY_DEFAULT_SYSTEM_NAME ||
    name === LEGACY_LAKELM_SYSTEM_NAME
  ) {
    return DEFAULT_SYSTEM_NAME
  }
  return name
}

export function resolveLogo(value?: string): string {
  const logo = value?.trim()
  if (
    !logo ||
    logo === LEGACY_DEFAULT_LOGO ||
    logo === PREVIOUS_DEFAULT_LOGO ||
    logo === ORGANIZATION_LOGO ||
    logo === LEGACY_LAKELM_LOGO
  ) {
    return DEFAULT_LOGO
  }
  return logo
}

export function resolveDocsLink(value?: string): string {
  const docsLink = value?.trim()
  if (!docsLink || docsLink === LEGACY_DEFAULT_DOCS_LINK) {
    return DEFAULT_DOCS_LINK
  }
  return docsLink
}

// LocalStorage Keys
export const STORAGE_KEYS = {
  SYSTEM_NAME: 'system_name',
  LOGO: 'logo',
  FOOTER_HTML: 'footer_html',
} as const
