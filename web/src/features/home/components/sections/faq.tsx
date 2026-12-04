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
import { ChevronDown } from 'lucide-react'

import { AnimateInView } from '@/components/animate-in-view'
import { StructuredData } from '@/components/structured-data'
import { normalizeInterfaceLanguage, toIntlLocale } from '@/i18n/languages'
import { localizeStructuredFAQItems } from '@/lib/core-page-structured-data'
import {
  createHomeStructuredData,
  HOME_FAQ_ITEMS,
  HOME_STRUCTURED_CONTENT,
} from '@/lib/home-structured-data'
import { SITE_LANGUAGE } from '@/lib/site-identity'

import { useHomeTranslation } from '../../use-home-translation'

export function FAQ() {
  const { i18n, t } = useHomeTranslation()
  const faqItems = localizeStructuredFAQItems(HOME_FAQ_ITEMS, (value) =>
    t(value)
  )
  const faqLanguage =
    toIntlLocale(
      normalizeInterfaceLanguage(i18n.resolvedLanguage || i18n.language)
    ) || SITE_LANGUAGE
  const structuredData = createHomeStructuredData(faqItems, faqLanguage, {
    name: `${t('Reliable AI models.')} ${t('Practical API pricing.')}`,
    description: t(HOME_STRUCTURED_CONTENT.page.description),
    breadcrumbName: '',
  })

  return (
    <section className='bg-muted/40 relative z-10 px-6 py-24 md:py-32'>
      <StructuredData
        key={faqLanguage}
        id='nexlane-page-structured-data'
        data={structuredData}
        preserveExisting={faqLanguage === SITE_LANGUAGE}
      />
      <div className='mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20'>
        <AnimateInView className='self-start lg:sticky lg:top-28'>
          <h2 className='font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'>
            {t('Questions developers ask before choosing an AI API')}
          </h2>
          <p className='text-muted-foreground mt-4 max-w-md text-base leading-7'>
            {t(
              'A practical starting point for comparing model quality, estimating token costs, and planning an integration.'
            )}
          </p>
        </AnimateInView>

        <div className='space-y-2'>
          {faqItems.map((item) => (
            <details
              key={item.question}
              className='group hover:bg-card open:bg-card open:border-border hover:border-border rounded-xl border border-transparent px-5 transition-colors'
            >
              <summary className='focus-visible:ring-ring/40 flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-4 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden'>
                {item.question}
                <span className='bg-muted text-foreground/70 flex size-7 shrink-0 items-center justify-center rounded-full border transition-transform duration-200 group-open:rotate-180'>
                  <ChevronDown className='size-4' />
                </span>
              </summary>
              <p className='text-muted-foreground max-w-2xl pb-5 text-sm leading-7'>
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
