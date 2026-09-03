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
  getPublicAppLinkRel,
  isEnglishMarketingPath,
  isLegalDocumentPath,
  resolveLegalSeoMetadata,
  resolveModelSeoMetadata,
  resolveModelTerminalSeoMetadata,
  resolveSeoMetadata,
} from '../seo'
import noindexPages from '../seo-noindex-pages.json'
import { isModelDetailSeoPath } from '../seo-routes'

describe('resolveSeoMetadata', () => {
  test('assigns dynamic pricing details to route-level SEO ownership', () => {
    assert.equal(isModelDetailSeoPath('/pricing/vendor%2Fmodel/'), true)
    assert.equal(isModelDetailSeoPath('/pricing/model'), true)
    assert.equal(isModelDetailSeoPath('/pricing'), false)
    assert.equal(isModelDetailSeoPath('/pricing/'), false)
  })

  test('keeps the static homepage fallback aligned with the shared manifest', () => {
    const html = readFileSync(
      new URL('../../../index.html', import.meta.url),
      'utf8'
    )
    const home = resolveSeoMetadata('/')
    const readMeta = (name: string) => {
      const match = html.match(
        new RegExp(`<meta\\s+name="${name}"\\s+content="([^"]+)"`, 's')
      )
      return match?.[1]?.replaceAll('&amp;', '&')
    }

    assert.equal(readMeta('title'), home.title)
    assert.equal(readMeta('description'), home.description)
    assert.equal(readMeta('keywords'), home.keywords)
  })

  test('puts the brand before the homepage value proposition', () => {
    assert.equal(
      resolveSeoMetadata('/').title,
      'LakeLM | Affordable AI Model API with Transparent Pricing'
    )
    assert.equal(
      resolveSeoMetadata('/', 'Example API').title,
      'Example API | Affordable AI Model API with Transparent Pricing'
    )
  })

  test('provides distinct title, description, and keyword metadata for every indexable landing page', () => {
    const paths = [
      '/',
      '/about',
      '/docs',
      '/roleplay-ai-api',
      '/character-chat-api',
      '/ai-companion-api',
      '/pricing',
    ]
    const metadata = paths.map((path) => resolveSeoMetadata(path))

    for (const [index, page] of metadata.entries()) {
      assert.equal(page.canonical, `https://lakelm.com${paths[index]}`)
      assert.equal(page.indexable, true)
      assert.ok(page.title.length >= 30, paths[index])
      assert.ok(page.description.length >= 100, paths[index])
      assert.ok(page.keywords.includes(', '), paths[index])
    }

    assert.equal(new Set(metadata.map((page) => page.title)).size, paths.length)
    assert.equal(
      new Set(metadata.map((page) => page.description)).size,
      paths.length
    )
    assert.equal(
      new Set(metadata.map((page) => page.keywords)).size,
      paths.length
    )
  })

  test('returns indexable metadata for the public pricing page', () => {
    const metadata = resolveSeoMetadata('/pricing/')

    assert.equal(metadata.title, 'AI Model API Pricing & Token Cost | LakeLM')
    assert.equal(metadata.canonical, 'https://lakelm.com/pricing')
    assert.equal(metadata.socialAccount, '@lakelm_api')
    assert.match(metadata.keywords, /input token price/)
    assert.match(metadata.keywords, /output token price/)
    assert.doesNotMatch(metadata.keywords, /DeepSeek|Kimi|GLM|MiniMax/)
    assert.match(metadata.robots, /index/)
  })

  test('keeps unresolved model detail routes out of search results', () => {
    const metadata = resolveSeoMetadata('/pricing/deepseek%2Fdeepseek-v4-flash')

    assert.match(metadata.title, /deepseek\/deepseek-v4-flash API Pricing/)
    assert.match(metadata.description, /roleplay/)
    assert.equal(metadata.canonical, 'https://lakelm.com/pricing')
    assert.equal(metadata.indexable, false)
    assert.equal(metadata.robots, 'noindex, nofollow')
  })

  test('gives terminal model states metadata that matches their visible outcome', () => {
    const catalogError = resolveModelTerminalSeoMetadata('catalog-error')
    const missingModel = resolveModelTerminalSeoMetadata(
      'not-found',
      'Example API'
    )

    assert.equal(
      catalogError.title,
      'Model Catalog Temporarily Unavailable | LakeLM'
    )
    assert.equal(
      catalogError.description,
      'Pricing data could not be loaded. Try again before choosing a model or estimating cost.'
    )
    assert.equal(catalogError.canonical, 'https://lakelm.com/pricing')
    assert.equal(catalogError.robots, 'noindex, nofollow')
    assert.doesNotMatch(catalogError.keywords, /gpt|claude|gemini/i)

    assert.equal(missingModel.title, 'Model Not Found | Example API')
    assert.equal(
      missingModel.description,
      "The model you're looking for doesn't exist."
    )
    assert.equal(missingModel.canonical, 'https://lakelm.com/pricing')
    assert.equal(missingModel.robots, 'noindex, nofollow')
  })

  test('returns indexable metadata after a model is verified', () => {
    const metadata = resolveModelSeoMetadata('deepseek/deepseek-v4-flash')

    assert.match(metadata.title, /deepseek\/deepseek-v4-flash API Pricing/)
    assert.equal(
      metadata.canonical,
      'https://lakelm.com/pricing/deepseek%2Fdeepseek-v4-flash'
    )
    assert.equal(metadata.indexable, true)
    assert.match(metadata.robots, /index/)
  })

  test('uses verified model facts in indexable detail metadata', () => {
    const metadata = resolveModelSeoMetadata(
      'lakelm/long-dialogue-200k',
      'LakeLM',
      {
        providerName: ' LakeLM   Labs ',
        contextLength: 200_000,
        capabilities: ['streaming', 'system_prompt', 'streaming', 'vision'],
        endpointTypes: ['openai-response', 'anthropic'],
      }
    )

    assert.equal(
      metadata.title,
      'lakelm/long-dialogue-200k API Pricing & 200K Context | LakeLM'
    )
    assert.match(metadata.description, /200K-token context/)
    assert.match(metadata.description, /LakeLM Labs provider/)
    assert.match(metadata.keywords, /200K context/)
    assert.match(metadata.keywords, /LakeLM Labs model API/)
    assert.match(
      metadata.keywords,
      /lakelm\/long-dialogue-200k openai response endpoint/
    )
    assert.match(
      metadata.keywords,
      /lakelm\/long-dialogue-200k anthropic endpoint/
    )
    assert.match(metadata.keywords, /streaming model/)
    assert.match(metadata.keywords, /system prompt model/)
    assert.equal(metadata.keywords.match(/streaming model/g)?.length, 1)
  })

  test('preserves catalog facts when a white-label brand is active', () => {
    const metadata = resolveModelSeoMetadata(
      'LakeLM Research/model-x',
      'Example API',
      {
        providerName: 'LakeLM Labs',
        contextLength: 32_000,
      }
    )

    assert.match(metadata.description, /LakeLM Labs provider/)
    assert.match(metadata.keywords, /LakeLM Labs model API/)
    assert.doesNotMatch(metadata.description, /Example API Labs/)
    assert.match(metadata.title, /\| Example API$/)
  })

  test('does not invent model facts when catalog metadata is invalid', () => {
    const metadata = resolveModelSeoMetadata('vendor/example', 'LakeLM', {
      providerName: '   ',
      contextLength: Number.NaN,
      capabilities: [],
    })

    assert.equal(
      metadata.title,
      'vendor/example API Pricing & Details | LakeLM'
    )
    assert.doesNotMatch(metadata.description, /token context/)
    assert.doesNotMatch(metadata.keywords, /NaN|undefined/)
  })

  test('returns distinct metadata for English solution landing pages', () => {
    const roleplay = resolveSeoMetadata('/roleplay-ai-api')
    const characterChat = resolveSeoMetadata('/character-chat-api')
    const companion = resolveSeoMetadata('/ai-companion-api')

    assert.match(roleplay.title, /Roleplay AI API/)
    assert.match(characterChat.title, /Character Chat API/)
    assert.match(companion.title, /AI Companion API/)
    assert.notEqual(roleplay.description, characterChat.description)
    assert.equal(companion.indexable, true)
    assert.equal(roleplay.locale, 'en_US')
    assert.equal(isEnglishMarketingPath('/'), true)
    assert.equal(isEnglishMarketingPath('/about'), true)
    assert.equal(isEnglishMarketingPath('/character-chat-api/'), true)
    assert.equal(isEnglishMarketingPath('/pricing'), true)
  })

  test('returns indexable English metadata for the API quickstart', () => {
    const metadata = resolveSeoMetadata('/docs/')

    assert.equal(metadata.title, 'API Quickstart for Chat Completions | LakeLM')
    assert.equal(metadata.canonical, 'https://lakelm.com/docs')
    assert.match(metadata.description, /cURL or Python/)
    assert.match(metadata.keywords, /Chat Completions API/)
    assert.equal(metadata.indexable, true)
    assert.equal(isEnglishMarketingPath('/docs/'), true)
  })

  test('keeps the brand name to one occurrence in branded page titles', () => {
    const about = resolveSeoMetadata('/about')
    const docs = resolveSeoMetadata('/docs')
    const customDocs = resolveSeoMetadata('/docs', 'Example API')
    const customHome = resolveSeoMetadata('/', 'Example API')

    assert.equal(about.title, 'About LakeLM AI Model API | LakeLM')
    assert.equal(docs.title, 'API Quickstart for Chat Completions | LakeLM')
    assert.equal(
      customDocs.title,
      'API Quickstart for Chat Completions | Example API'
    )
    assert.equal(
      customHome.title,
      'Example API | Affordable AI Model API with Transparent Pricing'
    )
    assert.doesNotMatch(customDocs.title, /LakeLM/)
  })

  test('avoids duplicated API wording when the configured brand already ends in API', () => {
    const metadata = resolveSeoMetadata('/roleplay-ai-api', 'Example API')

    assert.match(metadata.description, /Build with the Example API\./)
    assert.doesNotMatch(metadata.description, /API API/)
  })

  test('keeps the rankings preview out of search results', () => {
    const metadata = resolveSeoMetadata('/rankings')

    assert.equal(metadata.indexable, false)
    assert.equal(metadata.robots, 'noindex, nofollow')
    assert.equal(metadata.canonical, 'https://lakelm.com/rankings')
  })

  test('separates authenticated and unknown noindex metadata', () => {
    const dashboard = resolveSeoMetadata('/dashboard')
    const missing = resolveSeoMetadata('/not-a-real-page')

    assert.equal(dashboard.title, 'Developer Dashboard | LakeLM')
    assert.equal(dashboard.canonical, 'https://lakelm.com/dashboard')
    assert.equal(dashboard.indexable, false)
    assert.equal(dashboard.robots, 'noindex, nofollow')

    assert.equal(missing.title, 'Page Not Found | LakeLM')
    assert.match(missing.description, /could not be found/)
    assert.equal(missing.canonical, '')
    assert.equal(missing.indexable, false)
    assert.equal(missing.robots, 'noindex, nofollow')
  })

  test('gives every known noindex page a distinct document identity', () => {
    const pages = Object.entries(noindexPages)
    const metadata = pages.map(([path]) => resolveSeoMetadata(path))

    for (const [index, [path, page]] of pages.entries()) {
      assert.equal(metadata[index]?.title, `${page.title} | LakeLM`, path)
      assert.equal(metadata[index]?.description, page.description, path)
      assert.equal(metadata[index]?.keywords, page.keywords, path)
      assert.equal(
        metadata[index]?.canonical,
        `https://lakelm.com${path}`,
        path
      )
      assert.equal(metadata[index]?.indexable, false, path)
      assert.equal(metadata[index]?.robots, 'noindex, nofollow', path)
    }

    assert.equal(
      new Set(metadata.map((page) => page.title)).size,
      metadata.length
    )
  })

  test('inherits noindex metadata only for declared dynamic subpaths', () => {
    const dashboardSection = resolveSeoMetadata('/dashboard/overview')
    const settingsSection = resolveSeoMetadata('/system-settings/security')
    const unknownKeySubpath = resolveSeoMetadata('/keys/not-a-route')

    assert.equal(dashboardSection.title, 'Developer Dashboard | LakeLM')
    assert.equal(settingsSection.title, 'System Settings | LakeLM')
    assert.equal(dashboardSection.robots, 'noindex, nofollow')
    assert.equal(settingsSection.robots, 'noindex, nofollow')
    assert.equal(unknownKeySubpath.title, 'Page Not Found | LakeLM')
    assert.equal(unknownKeySubpath.canonical, '')
  })

  test('marks only declared application destinations nofollow from public pages', () => {
    assert.equal(getPublicAppLinkRel('/sign-in'), 'nofollow')
    assert.equal(
      getPublicAppLinkRel('/dashboard/overview?tab=costs'),
      'nofollow'
    )
    assert.equal(getPublicAppLinkRel('/keys#new-key'), 'nofollow')
    assert.equal(getPublicAppLinkRel('/pricing'), undefined)
    assert.equal(getPublicAppLinkRel('/keys/not-a-route'), undefined)
    assert.equal(getPublicAppLinkRel('https://docs.example.com'), undefined)
    assert.equal(getPublicAppLinkRel('/pricing', true), 'nofollow')
  })

  test('keeps unconfigured legal placeholders out of search results', () => {
    const privacy = resolveSeoMetadata('/privacy-policy')
    const agreement = resolveSeoMetadata('/user-agreement')

    assert.equal(privacy.indexable, false)
    assert.equal(privacy.robots, 'noindex, nofollow')
    assert.equal(agreement.indexable, false)
    assert.equal(agreement.robots, 'noindex, nofollow')
  })

  test('indexes legal pages only after inline content is available', () => {
    const configuredPrivacy = resolveLegalSeoMetadata('/privacy-policy', true)
    const externalAgreement = resolveLegalSeoMetadata('/user-agreement', false)

    assert.equal(configuredPrivacy.indexable, true)
    assert.equal(
      configuredPrivacy.robots,
      'index, follow, max-image-preview:large'
    )
    assert.equal(
      configuredPrivacy.canonical,
      'https://lakelm.com/privacy-policy'
    )
    assert.equal(externalAgreement.indexable, false)
    assert.equal(externalAgreement.robots, 'noindex, nofollow')
    assert.equal(isLegalDocumentPath('/privacy-policy/'), true)
    assert.equal(isLegalDocumentPath('/pricing'), false)
  })
})
