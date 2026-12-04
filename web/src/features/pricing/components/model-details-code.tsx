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
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  CodeBlock,
  CodeBlockCopyButton,
} from '@/components/ai-elements/code-block'
import { CopyButton } from '@/components/copy-button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SITE_ORIGIN } from '@/lib/site-identity'

import { replaceModelInPath } from '../lib/model-helpers'
import type { PricingModel } from '../types'
import {
  buildCodeSample,
  CODE_SAMPLE_LANG_HIGHLIGHT,
  CODE_SAMPLE_LANG_LABELS,
  type CodeSampleLang,
} from './model-details-code-samples'
import { ModelDetailsSubheading } from './model-details-section'

const CODE_SAMPLE_LANGS = Object.keys(
  CODE_SAMPLE_LANG_LABELS
) as CodeSampleLang[]

/** Tabbed request samples (cURL / Python / Node.js) for the current model. */
export function ModelDetailsCode(props: {
  model: PricingModel
  endpointMap: Record<string, { path?: string; method?: string }>
}) {
  const { t } = useTranslation()
  const endpoints = useMemo(() => {
    const types = props.model.supported_endpoint_types || []
    return types
      .map((type) => {
        const info = props.endpointMap[type] || {}
        let path = info.path || ''
        if (path && path.includes('{model}')) {
          path = replaceModelInPath(path, props.model.model_name || '')
        }
        return { type, path, method: info.method || 'POST' }
      })
      .filter((e) => Boolean(e.path))
  }, [props.model, props.endpointMap])

  const [endpointType, setEndpointType] = useState<string>(
    endpoints[0]?.type ?? ''
  )
  const [lang, setLang] = useState<CodeSampleLang>('curl')
  const activeEndpoint =
    endpoints.find((e) => e.type === endpointType) ?? endpoints[0]

  if (!activeEndpoint) return null

  const code = buildCodeSample(lang, activeEndpoint.type, {
    baseUrl: SITE_ORIGIN,
    apiKeyEnv: 'NEXLANE_API_KEY',
    modelName: props.model.model_name || '',
    endpointType: activeEndpoint.type,
    endpointPath: activeEndpoint.path,
  })

  return (
    <div>
      <ModelDetailsSubheading>{t('Code samples')}</ModelDetailsSubheading>

      <div className='flex flex-wrap items-center gap-2'>
        <Tabs
          value={lang}
          onValueChange={(value) => setLang(value as CodeSampleLang)}
        >
          <TabsList className='bg-muted/50 h-8 p-0.5'>
            {CODE_SAMPLE_LANGS.map((item) => (
              <TabsTrigger key={item} value={item} className='h-7 px-3 text-xs'>
                {CODE_SAMPLE_LANG_LABELS[item]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {endpoints.length > 1 && (
          <Tabs
            value={activeEndpoint.type}
            onValueChange={setEndpointType}
            className='ml-auto'
          >
            <TabsList className='bg-muted/50 h-8 p-0.5'>
              {endpoints.map((ep) => (
                <TabsTrigger
                  key={ep.type}
                  value={ep.type}
                  className='h-7 px-2.5 font-mono text-xs'
                >
                  {ep.type}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
      </div>

      <div className='mt-3 overflow-hidden rounded-lg border'>
        <div className='bg-muted/40 text-muted-foreground flex items-center justify-between gap-3 border-b px-3 py-1.5 text-[11px]'>
          <span className='inline-flex min-w-0 items-center gap-2'>
            <span className='font-semibold'>{t('Base URL')}</span>
            <code className='text-foreground truncate font-mono'>
              {SITE_ORIGIN}
            </code>
          </span>
          <CopyButton
            value={SITE_ORIGIN}
            className='size-6 shrink-0'
            iconClassName='size-3'
            tooltip={t('Copy')}
            successTooltip={t('Copied!')}
            aria-label={t('Copy')}
          />
        </div>
        <CodeBlock
          code={code}
          language={CODE_SAMPLE_LANG_HIGHLIGHT[lang]}
          className='rounded-none border-0'
        >
          <CodeBlockCopyButton />
        </CodeBlock>
      </div>

      <p className='text-muted-foreground mt-2 text-xs'>
        {t('Replace')}{' '}
        <code className='bg-muted rounded px-1 py-0.5 font-mono text-[11px]'>
          {'<YOUR_API_KEY>'}
        </code>{' '}
        {t('with the API key from your token settings.')}
      </p>
    </div>
  )
}
