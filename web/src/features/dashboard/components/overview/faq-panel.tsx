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
import { useTranslation } from 'react-i18next'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Markdown } from '@/components/ui/markdown'
import type { FAQItem } from '@/features/dashboard/types'

/** Common questions as a plain two-column list at the foot of the overview. */
export function FAQPanel(props: { items: FAQItem[] }) {
  const { t } = useTranslation()

  return (
    <section className='flex flex-col gap-2 pt-2'>
      <h2 className='text-base font-semibold'>{t('Common questions')}</h2>
      <Accordion className='grid w-full grid-cols-1 gap-x-10 md:grid-cols-2'>
        {props.items.map((item, idx) => {
          const key = item.id ?? `faq-${idx}`
          return (
            <AccordionItem
              key={key}
              value={`item-${key}`}
              className='border-border/60'
            >
              <AccordionTrigger className='text-start hover:no-underline'>
                <Markdown className='text-sm leading-relaxed font-medium'>
                  {item.question}
                </Markdown>
              </AccordionTrigger>
              <AccordionContent>
                <Markdown className='text-muted-foreground text-sm'>
                  {item.answer}
                </Markdown>
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>
    </section>
  )
}
