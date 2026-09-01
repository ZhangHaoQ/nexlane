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
import { describe, test } from 'node:test'

import aboutStructuredContentManifest from '../about-structured-content.json'
import {
  ABOUT_STRUCTURED_CONTENT,
  ABOUT_STRUCTURED_DATA,
  createAboutStructuredData,
} from '../about-structured-data'
import { localizeStructuredFAQItems } from '../core-page-structured-data'
import docsStructuredContentManifest from '../docs-structured-content.json'
import {
  DOCS_FAQ_ITEMS,
  DOCS_QUICKSTART_STEPS,
  DOCS_STRUCTURED_CONTENT,
  DOCS_STRUCTURED_DATA,
} from '../docs-structured-data'
import homeStructuredContentManifest from '../home-structured-content.json'
import {
  createHomeStructuredData,
  HOME_FAQ_ITEMS,
  HOME_STRUCTURED_CONTENT,
  HOME_STRUCTURED_DATA,
} from '../home-structured-data'
import {
  createLocalizedModelDetailFaqItems,
  createModelDetailFaqItems,
} from '../model-detail-faq'
import { createModelDetailStructuredData } from '../model-detail-structured-data'
import pricingStructuredContentManifest from '../pricing-structured-content.json'
import {
  createPricingStructuredData,
  MAX_PRICING_STRUCTURED_MODELS,
  PRICING_FAQ_ITEMS,
  PRICING_STRUCTURED_CONTENT,
  PRICING_STRUCTURED_DATA,
} from '../pricing-structured-data'
import rankingsStructuredContentManifest from '../rankings-structured-content.json'
import {
  createRankingsStructuredData,
  MAX_RANKINGS_STRUCTURED_MODELS,
  RANKINGS_FAQ_ITEMS,
  RANKINGS_STRUCTURED_CONTENT,
  RANKINGS_STRUCTURED_DATA,
} from '../rankings-structured-data'
import {
  SITE_BRAND,
  SITE_ORGANIZATION_ALTERNATE_NAMES,
  SITE_ORGANIZATION_DESCRIPTION,
  SITE_SOCIAL_PROFILE,
} from '../site-identity'
import { createSiteStructuredData } from '../site-structured-data'
import solutionStructuredContentManifest from '../solution-structured-content.json'
import {
  createSolutionStructuredData,
  SOLUTION_STRUCTURED_CONTENT,
  type SolutionSlug,
} from '../solution-structured-data'

describe('site structured data', () => {
  test('describes the LakeLM entity without leaking it into custom brands', () => {
    const lakeLm = JSON.stringify(createSiteStructuredData(SITE_BRAND))
    const customBrand = JSON.stringify(createSiteStructuredData('Example API'))

    assert.ok(lakeLm.includes(SITE_ORGANIZATION_DESCRIPTION))
    assert.ok(lakeLm.includes(SITE_SOCIAL_PROFILE))
    for (const alternateName of SITE_ORGANIZATION_ALTERNATE_NAMES) {
      assert.ok(lakeLm.includes(alternateName))
    }
    assert.match(lakeLm, /"logo":\{"@type":"ImageObject"/)
    assert.doesNotMatch(customBrand, /"description"/)
    assert.doesNotMatch(customBrand, /"sameAs"/)
    assert.doesNotMatch(customBrand, /"alternateName"/)
    assert.doesNotMatch(customBrand, /"logo"/)
  })
})

describe('home structured data', () => {
  test('connects one WebPage and the visible FAQ to the site graph', () => {
    const serialized = JSON.stringify(HOME_STRUCTURED_DATA)

    assert.match(serialized, /"@type":"WebPage"/)
    assert.match(serialized, /"@type":"FAQPage"/)
    assert.match(serialized, /https:\/\/lakelm\.com\/#website/)
    assert.equal(HOME_FAQ_ITEMS.length, 6)
    for (const item of HOME_FAQ_ITEMS) {
      assert.ok(serialized.includes(item.question))
      assert.ok(serialized.includes(item.answer))
    }
  })
})

describe('core public page structured data', () => {
  test('uses the per-page manifests for Page, Breadcrumb, and FAQ copy', () => {
    assert.deepEqual(HOME_STRUCTURED_CONTENT, homeStructuredContentManifest)
    assert.deepEqual(ABOUT_STRUCTURED_CONTENT, aboutStructuredContentManifest)
    assert.deepEqual(
      PRICING_STRUCTURED_CONTENT,
      pricingStructuredContentManifest
    )
    assert.deepEqual(
      RANKINGS_STRUCTURED_CONTENT,
      rankingsStructuredContentManifest
    )
    assert.deepEqual(HOME_FAQ_ITEMS, homeStructuredContentManifest.faq)
    assert.deepEqual(PRICING_FAQ_ITEMS, pricingStructuredContentManifest.faq)
    assert.deepEqual(RANKINGS_FAQ_ITEMS, rankingsStructuredContentManifest.faq)
  })

  test('links each breadcrumb node back to its page entity', () => {
    for (const data of [
      ABOUT_STRUCTURED_DATA,
      PRICING_STRUCTURED_DATA,
      RANKINGS_STRUCTURED_DATA,
    ]) {
      const page = data['@graph'][0]
      const breadcrumb = data['@graph'][1]
      const breadcrumbReference = page.breadcrumb

      assert.ok(breadcrumbReference)
      assert.equal(breadcrumbReference['@id'], breadcrumb['@id'])
      assert.match(breadcrumb['@id'], /#breadcrumb$/)
    }
  })

  test('connects the visible pricing FAQ to the pricing page', () => {
    const serialized = JSON.stringify(PRICING_STRUCTURED_DATA)

    assert.match(serialized, /"@type":"FAQPage"/)
    assert.match(serialized, /https:\/\/lakelm\.com\/pricing#faq/)
    assert.match(serialized, /https:\/\/lakelm\.com\/pricing#webpage/)
    assert.equal(PRICING_FAQ_ITEMS.length, 3)
    for (const item of PRICING_FAQ_ITEMS) {
      assert.ok(serialized.includes(item.question))
      assert.ok(serialized.includes(item.answer))
    }
  })

  test('describes visible pricing models in their displayed order', () => {
    const data = createPricingStructuredData(PRICING_FAQ_ITEMS, 'en', [
      ' zeta/model ',
      '',
      'alpha & beta',
      'zeta/model',
    ])
    const page = data['@graph'].find(
      (item) => item['@type'] === 'CollectionPage'
    )
    const catalog = data['@graph'].find(
      (item) => item['@type'] === 'ItemList'
    ) as Record<string, unknown> | undefined

    assert.ok(page)
    assert.ok(catalog)
    assert.deepEqual(page.mainEntity, {
      '@id': 'https://lakelm.com/pricing#model-catalog',
    })
    assert.equal(catalog['numberOfItems'], 2)
    assert.deepEqual(catalog['itemListElement'], [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'zeta/model',
        url: 'https://lakelm.com/pricing/zeta%2Fmodel',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'alpha & beta',
        url: 'https://lakelm.com/pricing/alpha%20%26%20beta',
      },
    ])
    assert.ok(data['@graph'].some((item) => item['@type'] === 'FAQPage'))
  })

  test('caps pricing catalog entries while reporting the full visible count', () => {
    const modelNames = Array.from(
      { length: 105 },
      (_, index) => `model-${String(index + 1).padStart(3, '0')}`
    )
    const data = createPricingStructuredData(
      PRICING_FAQ_ITEMS,
      'en',
      modelNames
    )
    const catalog = data['@graph'].find(
      (item) => item['@type'] === 'ItemList'
    ) as Record<string, unknown> | undefined

    assert.ok(catalog)
    const itemListElement = catalog['itemListElement'] as Array<
      Record<string, unknown>
    >
    assert.equal(catalog['numberOfItems'], modelNames.length)
    assert.equal(itemListElement.length, MAX_PRICING_STRUCTURED_MODELS)
    assert.equal(
      itemListElement.at(-1)?.['position'],
      MAX_PRICING_STRUCTURED_MODELS
    )
  })

  test('connects the visible rankings FAQ to the rankings page', () => {
    const serialized = JSON.stringify(RANKINGS_STRUCTURED_DATA)

    assert.match(serialized, /"@type":"FAQPage"/)
    assert.match(serialized, /https:\/\/lakelm\.com\/rankings#faq/)
    assert.match(serialized, /https:\/\/lakelm\.com\/rankings#webpage/)
    assert.equal(RANKINGS_FAQ_ITEMS.length, 3)
    for (const item of RANKINGS_FAQ_ITEMS) {
      assert.ok(serialized.includes(item.question))
      assert.ok(serialized.includes(item.answer))
    }
  })

  test('describes ranked models in the current visible period and order', () => {
    const data = createRankingsStructuredData(
      RANKINGS_FAQ_ITEMS,
      'en',
      [' zeta/model ', '', 'alpha & beta', 'zeta/model'],
      'month',
      'AI Model Rankings · Month'
    )
    const page = data['@graph'].find(
      (item) => item['@type'] === 'CollectionPage'
    )
    const rankingList = data['@graph'].find(
      (item) => item['@type'] === 'ItemList'
    ) as Record<string, unknown> | undefined

    assert.ok(page)
    assert.ok(rankingList)
    assert.deepEqual(page.mainEntity, {
      '@id': 'https://lakelm.com/rankings#model-ranking',
    })
    assert.equal(rankingList['name'], 'AI Model Rankings · Month')
    assert.equal(rankingList['inLanguage'], 'en')
    assert.equal(
      rankingList['itemListOrder'],
      'https://schema.org/ItemListOrderAscending'
    )
    assert.equal(rankingList['numberOfItems'], 2)
    assert.deepEqual(rankingList['itemListElement'], [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'zeta/model',
        url: 'https://lakelm.com/pricing/zeta%2Fmodel',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'alpha & beta',
        url: 'https://lakelm.com/pricing/alpha%20%26%20beta',
      },
    ])
    assert.ok(data['@graph'].some((item) => item['@type'] === 'FAQPage'))
  })

  test('does not publish model detail URLs when pricing is not public', () => {
    const data = createRankingsStructuredData(
      RANKINGS_FAQ_ITEMS,
      'en',
      ['zeta/model', 'alpha & beta'],
      'week',
      'AI Model Rankings · Week',
      false
    )
    const rankingList = data['@graph'].find(
      (item) => item['@type'] === 'ItemList'
    ) as Record<string, unknown> | undefined

    assert.ok(rankingList)
    assert.deepEqual(rankingList['itemListElement'], [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'zeta/model',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'alpha & beta',
      },
    ])
    assert.doesNotMatch(JSON.stringify(rankingList), /\/pricing\//)
  })

  test('caps ranked model entries and omits an empty ranking list', () => {
    const modelNames = Array.from(
      { length: 105 },
      (_, index) => `ranked-model-${String(index + 1).padStart(3, '0')}`
    )
    const populated = createRankingsStructuredData(
      RANKINGS_FAQ_ITEMS,
      'en',
      modelNames,
      'year'
    )
    const rankingList = populated['@graph'].find(
      (item) => item['@type'] === 'ItemList'
    ) as Record<string, unknown> | undefined
    const empty = createRankingsStructuredData(
      RANKINGS_FAQ_ITEMS,
      'en',
      [' ', ''],
      'today'
    )

    assert.ok(rankingList)
    const entries = rankingList['itemListElement'] as Array<
      Record<string, unknown>
    >
    assert.equal(rankingList['numberOfItems'], modelNames.length)
    assert.equal(entries.length, MAX_RANKINGS_STRUCTURED_MODELS)
    assert.equal(entries.at(-1)?.['position'], MAX_RANKINGS_STRUCTURED_MODELS)
    assert.equal(
      empty['@graph'].some((item) => item['@type'] === 'ItemList'),
      false
    )
  })

  test('keeps localized page and FAQ copy aligned with the visible language', () => {
    const translate = (value: string) => `本地化：${value}`
    const localizedPage = {
      name: translate('Page name'),
      description: translate('Page description'),
      breadcrumbName: translate('Breadcrumb name'),
    }
    const cases = [
      {
        data: createHomeStructuredData(
          localizeStructuredFAQItems(HOME_FAQ_ITEMS, translate),
          'zh-CN',
          localizedPage
        ),
        count: HOME_FAQ_ITEMS.length,
        hasBreadcrumb: false,
      },
      {
        data: createPricingStructuredData(
          localizeStructuredFAQItems(PRICING_FAQ_ITEMS, translate),
          'zh-CN',
          [],
          localizedPage
        ),
        count: PRICING_FAQ_ITEMS.length,
        hasBreadcrumb: true,
      },
      {
        data: createRankingsStructuredData(
          localizeStructuredFAQItems(RANKINGS_FAQ_ITEMS, translate),
          'zh-CN',
          [],
          'week',
          undefined,
          true,
          localizedPage
        ),
        count: RANKINGS_FAQ_ITEMS.length,
        hasBreadcrumb: true,
      },
    ]

    for (const testCase of cases) {
      const page = testCase.data['@graph'][0]
      assert.equal(page.inLanguage, 'zh-CN')
      assert.equal(page.name, localizedPage.name)
      assert.equal(page.description, localizedPage.description)

      if (testCase.hasBreadcrumb) {
        const breadcrumb = testCase.data['@graph'].find(
          (item) => item['@type'] === 'BreadcrumbList'
        ) as { itemListElement?: Array<{ name?: string }> } | undefined
        assert.equal(
          breadcrumb?.itemListElement?.[1]?.name,
          localizedPage.breadcrumbName
        )
      }

      const faq = testCase.data['@graph'].find(
        (item) => item['@type'] === 'FAQPage'
      )
      assert.ok(faq)
      assert.equal(faq.inLanguage, 'zh-CN')
      const mainEntity = faq.mainEntity
      assert.ok(mainEntity)
      assert.equal(mainEntity.length, testCase.count)
      assert.ok(
        mainEntity.every(
          (item) =>
            item.name.startsWith('本地化：') &&
            item.acceptedAnswer.text.startsWith('本地化：')
        )
      )
    }
  })

  test('keeps the default About page aligned with the visible language', () => {
    const localizedPage = {
      name: '关于 LakeLM',
      description: '本地化的 About 页面说明',
      breadcrumbName: '关于 LakeLM',
    }
    const data = createAboutStructuredData(localizedPage, 'zh-CN')
    const page = data['@graph'][0]
    const breadcrumb = data['@graph'][1] as {
      itemListElement?: Array<{ name?: string }>
    }

    assert.equal(page.inLanguage, 'zh-CN')
    assert.equal(page.name, localizedPage.name)
    assert.equal(page.description, localizedPage.description)
    assert.equal(
      breadcrumb.itemListElement?.[1]?.name,
      localizedPage.breadcrumbName
    )
  })
})

describe('English guide structured data', () => {
  test('uses the Docs manifest for visible HowTo steps and FAQ Schema', () => {
    assert.deepEqual(DOCS_STRUCTURED_CONTENT, docsStructuredContentManifest)
    assert.deepEqual(DOCS_QUICKSTART_STEPS, docsStructuredContentManifest.steps)
    assert.deepEqual(DOCS_FAQ_ITEMS, docsStructuredContentManifest.faq)

    const serialized = JSON.stringify(DOCS_STRUCTURED_DATA)
    assert.match(serialized, /"@type":"HowTo"/)
    assert.match(serialized, /"@type":"FAQPage"/)
    for (const step of docsStructuredContentManifest.steps) {
      assert.ok(serialized.includes(step.title))
      assert.ok(serialized.includes(step.description))
    }
    for (const item of docsStructuredContentManifest.faq) {
      assert.ok(serialized.includes(item.question))
      assert.ok(serialized.includes(item.answer))
    }
  })

  test('uses one solution manifest for visible titles, summaries, and FAQ Schema', () => {
    assert.deepEqual(
      SOLUTION_STRUCTURED_CONTENT,
      solutionStructuredContentManifest
    )
    const slugs: SolutionSlug[] = [
      'roleplay-ai-api',
      'character-chat-api',
      'ai-companion-api',
    ]
    for (const slug of slugs) {
      const content = solutionStructuredContentManifest[slug]
      const serialized = JSON.stringify(createSolutionStructuredData(slug))
      assert.ok(serialized.includes(content.label))
      assert.ok(serialized.includes(content.title))
      assert.ok(serialized.includes(content.summary))
      assert.match(serialized, /"@type":"FAQPage"/)
      for (const item of content.faq) {
        assert.ok(serialized.includes(item.question))
        assert.ok(serialized.includes(item.answer))
      }
    }
  })
})

describe('model detail FAQ content', () => {
  test('keeps the model H1, visible evaluation intro, and pricing breadcrumb in Schema', () => {
    const modelName = 'vendor/example-model'
    const canonical = 'https://lakelm.com/pricing/vendor%2Fexample-model'
    const description = '本地化的可见模型评估简介'
    const breadcrumbName = 'AI 模型定价'
    const faqItems = createLocalizedModelDetailFaqItems(
      modelName,
      (value, variables) =>
        `本地化：${value}`.replaceAll('{{modelName}}', variables.modelName)
    )
    const data = createModelDetailStructuredData({
      modelName,
      canonical,
      description,
      breadcrumbName,
      language: 'zh-CN',
      faqItems,
    })
    const page = data['@graph'][0]
    const breadcrumb = data['@graph'][1] as {
      itemListElement: Array<{ name: string }>
    }
    const faq = data['@graph'][2]

    assert.equal(page.name, modelName)
    assert.equal(page.description, description)
    assert.equal(page.inLanguage, 'zh-CN')
    assert.equal(breadcrumb.itemListElement[1]?.name, breadcrumbName)
    assert.equal(faq.inLanguage, 'zh-CN')
    assert.deepEqual(
      faq.mainEntity.map((item) => item.name),
      faqItems.map((item) => item.question)
    )
  })

  test('creates model-specific questions without changing factual answers', () => {
    const modelName = 'vendor/example-model'
    const items = createModelDetailFaqItems(modelName)
    const serialized = JSON.stringify(items)

    assert.equal(items.length, 3)
    assert.equal(serialized.match(/vendor\/example-model/g)?.length, 3)
    assert.match(serialized, /same system prompt/)
    assert.match(serialized, /usage records/)
    assert.match(serialized, /Confirm the endpoint, parameters, modalities/)
    assert.doesNotMatch(serialized, /{{modelName}}/)
  })

  test('uses one translated FAQ result for visible copy and structured data', () => {
    const translations = new Map([
      [
        'How should I test {{modelName}} for roleplay or character chat?',
        '如何测试 {{modelName}} 是否适合角色扮演或角色聊天？',
      ],
      [
        'How do I estimate the API cost of {{modelName}}?',
        '如何估算 {{modelName}} 的 API 成本？',
      ],
      [
        'Can I switch to {{modelName}} without changing my application?',
        '无需修改应用就能切换到 {{modelName}} 吗？',
      ],
    ])
    const items = createLocalizedModelDetailFaqItems(
      'vendor/example-model',
      (value, variables) =>
        (translations.get(value) || value).replaceAll(
          '{{modelName}}',
          variables.modelName
        )
    )

    assert.deepEqual(
      items.map((item) => item.question),
      [
        '如何测试 vendor/example-model 是否适合角色扮演或角色聊天？',
        '如何估算 vendor/example-model 的 API 成本？',
        '无需修改应用就能切换到 vendor/example-model 吗？',
      ]
    )
    assert.ok(items.every((item) => !item.question.includes('{{modelName}}')))
    assert.ok(items.every((item) => item.answer.length > 0))
  })
})
