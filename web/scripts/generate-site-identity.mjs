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
import fs from 'node:fs/promises'
import path from 'node:path'

const SOURCE_PATH = path.resolve('src/lib/site-identity.json')
const OUTPUT_PATH = path.resolve('src/lib/site-identity.ts')
const checkOnly = process.argv.includes('--check')
const identity = JSON.parse(await fs.readFile(SOURCE_PATH, 'utf8'))

function quote(value) {
  return `'${value
    .replaceAll('\\', '\\\\')
    .replaceAll("'", "\\'")
    .replaceAll('\r', '\\r')
    .replaceAll('\n', '\\n')}'`
}

const alternateNames = identity.organization.alternateNames
  .map((name) => `  ${quote(name)},`)
  .join('\n')
const generated = `/*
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
// Generated from site-identity.json. Run \`pnpm run seo:identity\` after edits.
export const SITE_ORIGIN = ${quote(identity.origin)}
export const SITE_BRAND = ${quote(identity.brand)}
export const SITE_LANGUAGE = ${quote(identity.language)}
export const SITE_LOCALE = ${quote(identity.locale)}
export const SITE_SOCIAL_ACCOUNT = ${quote(identity.social.account)}
export const SITE_SOCIAL_PROFILE = ${quote(identity.social.profile)}
export const SITE_SOCIAL_IMAGE_PATH = ${quote(identity.socialImage.path)}
export const SITE_SOCIAL_IMAGE_TYPE = ${quote(identity.socialImage.type)}
export const SITE_SOCIAL_IMAGE_WIDTH = ${identity.socialImage.width}
export const SITE_SOCIAL_IMAGE_HEIGHT = ${identity.socialImage.height}
export const SITE_SOCIAL_IMAGE_ALT =
  ${quote(identity.socialImage.alt)}
export const SITE_ORGANIZATION_DESCRIPTION =
  ${quote(identity.organization.description)}
export const SITE_ORGANIZATION_ALTERNATE_NAMES = [
${alternateNames}
] as const
export const SITE_ORGANIZATION_LOGO_PATH = ${quote(identity.organization.logo.path)}
export const SITE_ORGANIZATION_LOGO_TYPE = ${quote(identity.organization.logo.type)}
export const SITE_ORGANIZATION_LOGO_WIDTH = ${identity.organization.logo.width}
export const SITE_ORGANIZATION_LOGO_HEIGHT = ${identity.organization.logo.height}

export function createSiteUrl(path: string): string {
  return \`\${SITE_ORIGIN}\${path}\`
}
`

if (checkOnly) {
  const current = await fs.readFile(OUTPUT_PATH, 'utf8')
  if (current !== generated) {
    console.error(
      'src/lib/site-identity.ts is stale. Run `pnpm run seo:identity` and commit the result.'
    )
    process.exitCode = 1
  } else {
    console.log('Verified generated site identity constants.')
  }
} else {
  await fs.writeFile(OUTPUT_PATH, generated, 'utf8')
  console.log(`Generated ${path.relative(process.cwd(), OUTPUT_PATH)}.`)
}
