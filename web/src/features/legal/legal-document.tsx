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
import { useQuery } from '@tanstack/react-query'
import { FileWarning } from 'lucide-react'
import { lazy, Suspense, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout/components/public-layout'
import { StructuredData } from '@/components/structured-data'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { DEFAULT_SYSTEM_NAME } from '@/lib/constants'
import { isHttpUrl, isLikelyHtml } from '@/lib/content-format'
import { applySeoMetadataToDocument } from '@/lib/document-seo'
import { createLegalStructuredData } from '@/lib/legal-structured-data'
import { PUBLIC_QUERY_RETRY_OPTIONS } from '@/lib/public-query'
import { resolveLegalSeoMetadata, type LegalDocumentPath } from '@/lib/seo'
import { documentSeoNeedsClientUpdate } from '@/lib/seo-bootstrap'
import { useSystemConfigStore } from '@/stores/system-config-store'

import {
  LegalDocumentBodyLoadingState,
  LegalDocumentLoadingState,
} from './legal-document-loading-state'
import type { LegalDocumentResponse } from './types'

const RichContent = lazy(() =>
  import('@/components/rich-content').then((module) => ({
    default: module.RichContent,
  }))
)

type LegalDocumentProps = {
  pathname: LegalDocumentPath
  title: string
  queryKey: string
  fetchDocument: () => Promise<LegalDocumentResponse>
  emptyMessage: string
}

export function LegalDocument({
  pathname,
  title,
  queryKey,
  fetchDocument,
  emptyMessage,
}: LegalDocumentProps) {
  const { t } = useTranslation()
  const systemName = useSystemConfigStore((state) => state.config.systemName)
  const { data, isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: fetchDocument,
    staleTime: 10 * 60 * 1000,
    ...PUBLIC_QUERY_RETRY_OPTIONS,
  })

  const rawContent = data?.data?.trim() ?? ''
  const hasContent = rawContent.length > 0
  const isUrl = hasContent && isHttpUrl(rawContent)
  const contentIsHtml = hasContent && isLikelyHtml(rawContent)
  const success = data?.success ?? false
  const hasInlineContent = success && hasContent && !isUrl

  useEffect(() => {
    const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
    if (isLoading && !documentSeoNeedsClientUpdate(pathname, brand)) {
      return
    }
    const metadata = resolveLegalSeoMetadata(pathname, hasInlineContent, brand)
    applySeoMetadataToDocument(metadata, brand)
  }, [hasInlineContent, isLoading, pathname, systemName])

  useEffect(
    () => () => {
      document.head.querySelector('#nexlane-page-structured-data')?.remove()
    },
    []
  )

  useEffect(() => {
    if (isLoading || hasInlineContent) return
    document.head.querySelector('#nexlane-page-structured-data')?.remove()
  }, [hasInlineContent, isLoading])

  if (isLoading) {
    return (
      <PublicLayout>
        <LegalDocumentLoadingState
          title={title}
          loadingLabel={t('Loading...')}
        />
      </PublicLayout>
    )
  }

  if (!success || !hasContent) {
    return (
      <PublicLayout>
        <div className='mx-auto max-w-2xl py-12'>
          <Card className='rounded-2xl border-dashed shadow-xs'>
            <CardHeader className='flex flex-row items-center gap-4'>
              <div className='bg-muted rounded-lg p-2'>
                <FileWarning className='text-muted-foreground h-5 w-5' />
              </div>
              <div className='space-y-1'>
                <h1 className='font-display text-2xl font-bold tracking-tight'>
                  {title}
                </h1>
                <p className='text-muted-foreground text-sm'>
                  {data?.message || emptyMessage}
                </p>
              </div>
            </CardHeader>
          </Card>
        </div>
      </PublicLayout>
    )
  }

  if (isUrl) {
    return (
      <PublicLayout>
        <div className='mx-auto max-w-2xl py-12'>
          <Card className='rounded-2xl shadow-xs'>
            <CardHeader>
              <h1 className='font-display text-2xl font-bold tracking-tight'>
                {title}
              </h1>
            </CardHeader>
            <CardContent className='space-y-4'>
              <p className='text-muted-foreground text-sm'>
                {t(
                  'The administrator configured an external link for this document.'
                )}
              </p>
              <Button
                render={
                  <a
                    href={rawContent}
                    target='_blank'
                    rel='noopener noreferrer'
                  />
                }
              >
                {t('View document')}
              </Button>
            </CardContent>
          </Card>
        </div>
      </PublicLayout>
    )
  }

  return (
    <>
      {hasInlineContent ? (
        <StructuredData
          id='nexlane-page-structured-data'
          data={createLegalStructuredData(pathname, systemName)}
        />
      ) : null}
      <PublicLayout showMainContainer={!contentIsHtml}>
        {contentIsHtml ? (
          <main id='main-content' tabIndex={-1} className='outline-none'>
            <Suspense
              fallback={
                <LegalDocumentLoadingState
                  title={title}
                  loadingLabel={t('Loading...')}
                />
              }
            >
              <h1 className='sr-only'>{title}</h1>
              <RichContent
                mode='html'
                htmlVariant='isolated'
                content={rawContent}
              />
            </Suspense>
          </main>
        ) : (
          <div className='mx-auto max-w-4xl space-y-8 py-12'>
            <div className='border-border/60 border-b pb-8'>
              <h1 className='font-display text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.02] font-bold tracking-tight text-balance'>
                {title}
              </h1>
            </div>

            <Suspense
              fallback={
                <LegalDocumentBodyLoadingState loadingLabel={t('Loading...')} />
              }
            >
              <RichContent
                mode='markdown'
                content={rawContent}
                className='prose-neutral dark:prose-invert max-w-none'
              />
            </Suspense>
          </div>
        )}
      </PublicLayout>
    </>
  )
}
