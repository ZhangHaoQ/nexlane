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
import { AnimateInView } from '@/components/animate-in-view'

import { useHomeTranslation } from '../../use-home-translation'

/** Three-step quickstart: key, base URL, model. */
export function Steps() {
  const { t } = useHomeTranslation()
  const steps = [
    {
      title: t('Create an API key'),
      body: t('Sign up and create a key for your project in the console.'),
    },
    {
      title: t('Change the base URL'),
      body: t(
        'Point your OpenAI or Anthropic SDK at Nexlane. The rest of your code stays the same.'
      ),
    },
    {
      title: t('Choose a model'),
      body: t(
        'Change the model name to try another provider. Track the cost and latency of each request in the console.'
      ),
    },
  ]

  return (
    <section className='relative z-10 px-4 py-20 sm:px-6 md:py-24'>
      <div className='mx-auto max-w-6xl'>
        <AnimateInView>
          <h2 className='font-display text-[clamp(1.6rem,3vw,2.25rem)] leading-tight font-bold tracking-tight'>
            {t('Up and running in three steps')}
          </h2>
        </AnimateInView>
        <ol className='mt-10 grid gap-8 md:grid-cols-3 md:gap-6'>
          {steps.map((step, index) => (
            <AnimateInView
              as='li'
              key={step.title}
              delay={index * 80}
              className='border-foreground flex flex-col gap-3 border-t-2 pt-5'
            >
              <span className='text-primary font-mono text-sm'>
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className='text-xl font-semibold'>{step.title}</h3>
              <p className='text-muted-foreground text-[15px] leading-7'>
                {step.body}
              </p>
            </AnimateInView>
          ))}
        </ol>
      </div>
    </section>
  )
}
