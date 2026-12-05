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
// Generated from site-identity.json. Run `pnpm run seo:identity` after edits.
export const SITE_ORIGIN = 'https://nexlanerouter.ai'
export const SITE_BRAND = 'Nexlane'
export const SITE_LANGUAGE = 'en'
export const SITE_LOCALE = 'en_US'
export const SITE_SOCIAL_ACCOUNT = '@nexlane_api'
export const SITE_SOCIAL_PROFILE = 'https://x.com/nexlane_api'
export const SITE_SOCIAL_IMAGE_PATH = '/nexlane-social-card.jpg'
export const SITE_SOCIAL_IMAGE_TYPE = 'image/jpeg'
export const SITE_SOCIAL_IMAGE_WIDTH = 1200
export const SITE_SOCIAL_IMAGE_HEIGHT = 630
export const SITE_SOCIAL_IMAGE_ALT =
  'reliable AI models with practical API pricing'
export const SITE_ORGANIZATION_DESCRIPTION =
  'Nexlane helps developers compare AI model quality and token pricing, access multiple models through one API, and control production usage costs.'
export const SITE_ORGANIZATION_ALTERNATE_NAMES = [
  'Nexlane API',
  'nexlanerouter.ai',
] as const
export const SITE_ORGANIZATION_LOGO_PATH = '/nexlane-organization-logo.png'
export const SITE_ORGANIZATION_LOGO_TYPE = 'image/png'
export const SITE_ORGANIZATION_LOGO_WIDTH = 256
export const SITE_ORGANIZATION_LOGO_HEIGHT = 256

export function createSiteUrl(path: string): string {
  return `${SITE_ORIGIN}${path}`
}
