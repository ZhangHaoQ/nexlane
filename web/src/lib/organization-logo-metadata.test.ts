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
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'

import {
  DEFAULT_LOGO,
  LEGACY_DEFAULT_LOGO,
  ORGANIZATION_LOGO,
  PREVIOUS_DEFAULT_LOGO,
  resolveLogo,
} from '@/lib/constants'
import { SITE_ORGANIZATION_LOGO_PATH } from '@/lib/site-identity'
import {
  createSiteStructuredData,
  ORGANIZATION_LOGO_METADATA,
} from '@/lib/site-structured-data'

describe('organization logo metadata', () => {
  test('uses a compact brand asset for the default interface logo', () => {
    assert.equal(DEFAULT_LOGO, '/nexlane-interface-logo.png?v=2')
    assert.equal(resolveLogo(), DEFAULT_LOGO)
    assert.equal(resolveLogo(LEGACY_DEFAULT_LOGO), DEFAULT_LOGO)
    assert.equal(resolveLogo(PREVIOUS_DEFAULT_LOGO), DEFAULT_LOGO)
    assert.equal(resolveLogo(ORGANIZATION_LOGO), DEFAULT_LOGO)
    assert.equal(
      resolveLogo('https://cdn.example.com/custom-logo.svg'),
      'https://cdn.example.com/custom-logo.svg'
    )
  })

  test('keeps the interface asset small without changing the brand image', () => {
    const interfaceImage = readFileSync(
      new URL('../../public/nexlane-interface-logo.png', import.meta.url)
    )
    const organizationImage = readFileSync(
      new URL(`../../public${SITE_ORGANIZATION_LOGO_PATH}`, import.meta.url)
    )

    assert.equal(interfaceImage.toString('ascii', 1, 4), 'PNG')
    assert.equal(interfaceImage.readUInt32BE(16), 64)
    assert.equal(interfaceImage.readUInt32BE(20), 64)
    assert.ok(interfaceImage.byteLength < organizationImage.byteLength)
  })

  test('matches the structured Organization logo to the physical PNG', () => {
    const image = readFileSync(
      new URL(`../../public${SITE_ORGANIZATION_LOGO_PATH}`, import.meta.url)
    )

    assert.equal(
      new URL(ORGANIZATION_LOGO_METADATA.url).pathname,
      ORGANIZATION_LOGO
    )
    assert.equal(image.toString('ascii', 1, 4), 'PNG')
    assert.equal(image.readUInt32BE(16), ORGANIZATION_LOGO_METADATA.width)
    assert.equal(image.readUInt32BE(20), ORGANIZATION_LOGO_METADATA.height)
    assert.ok(ORGANIZATION_LOGO_METADATA.width >= 112)
    assert.equal(
      ORGANIZATION_LOGO_METADATA.width,
      ORGANIZATION_LOGO_METADATA.height
    )
  })

  test('keeps the static homepage Organization logo aligned', () => {
    const html = readFileSync(
      new URL('../../index.html', import.meta.url),
      'utf8'
    )
    const serializedLogo = JSON.stringify({
      '@type': 'ImageObject',
      url: ORGANIZATION_LOGO_METADATA.url,
      contentUrl: ORGANIZATION_LOGO_METADATA.url,
      width: ORGANIZATION_LOGO_METADATA.width,
      height: ORGANIZATION_LOGO_METADATA.height,
    })
    const normalizedHtml = html.replaceAll(/\s+/g, '')

    assert.ok(normalizedHtml.includes(`"logo":${serializedLogo}`))
  })

  test('does not assign the Nexlane logo to a custom Organization name', () => {
    const customGraph = createSiteStructuredData('Example API')['@graph']
    const organization = customGraph.find(
      (node) => node['@type'] === 'Organization'
    )

    assert.ok(organization)
    assert.equal('logo' in organization, false)
  })
})
