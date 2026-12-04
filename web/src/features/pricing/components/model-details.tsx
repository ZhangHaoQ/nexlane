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
import { Link, useParams, useSearch } from '@tanstack/react-router'
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { sideDrawerContentClassName } from '@/components/drawer-layout'
import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { StructuredData } from '@/components/structured-data'
import { buttonVariants } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { normalizeInterfaceLanguage, toIntlLocale } from '@/i18n/languages'
import { DEFAULT_SYSTEM_NAME } from '@/lib/constants'
import { applySeoMetadataToDocument } from '@/lib/document-seo'
import { createLocalizedModelDetailFaqItems } from '@/lib/model-detail-faq'
import { createModelDetailStructuredData } from '@/lib/model-detail-structured-data'
import { PRICING_STRUCTURED_CONTENT } from '@/lib/pricing-structured-data'
import {
  resolveModelSeoMetadata,
  resolveModelTerminalSeoMetadata,
  resolveSeoMetadata,
} from '@/lib/seo'
import { documentSeoNeedsClientUpdate } from '@/lib/seo-bootstrap'
import { SITE_BRAND } from '@/lib/site-identity'
import { cn } from '@/lib/utils'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { DEFAULT_TOKEN_UNIT } from '../constants'
import { useCatalogRetry } from '../hooks/use-catalog-retry'
import { usePricingData } from '../hooks/use-pricing-data'
import { shouldShowCatalogFailure } from '../lib/catalog-retry'
import type { PricingModel, TokenUnit } from '../types'
import { CatalogRetryButton } from './catalog-retry-button'
import { DynamicPricingBreakdown } from './dynamic-pricing-breakdown'
import { ModelComparisonLinks } from './model-comparison-links'
import { ModelDetailsBasePrice } from './model-details-base-price'
import { ModelDetailsEndpoints } from './model-details-endpoints'
import {
  ModelDetailsHeader,
  type ModelDetailsVariant,
} from './model-details-header'
import { ModelDetailsLoadingState } from './model-details-loading-state'
import { ModelDetailsGroupPricing } from './model-details-pricing-table'
import { ModelDetailsRelated } from './model-details-related'
import { ModelDetailsSection } from './model-details-section'
import { ModelDetailsSpecs } from './model-details-specs'
import { ModelDetailsTerminalState } from './model-details-terminal-state'

const ModelDetailsApi = lazy(() =>
  import('./model-details-api').then((module) => ({
    default: module.ModelDetailsApi,
  }))
)
const ModelDetailsPerformance = lazy(() =>
  import('./model-details-performance').then((module) => ({
    default: module.ModelDetailsPerformance,
  }))
)

function ModelEvaluationGuide(props: { modelName: string }) {
  const { t } = useTranslation()
  const faqItems = createLocalizedModelDetailFaqItems(
    props.modelName,
    (value, variables) => t(value, variables)
  )

  return (
    <section
      aria-labelledby='model-evaluation-title'
      className='border-border/50 mt-16 grid gap-10 border-t pt-12 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16'
    >
      <div>
        <h2
          id='model-evaluation-title'
          className='font-display text-2xl font-bold tracking-tight text-balance sm:text-3xl'
        >
          {t('Evaluate {{modelName}} before production', {
            modelName: props.modelName,
          })}
        </h2>
        <p className='text-muted-foreground mt-4 max-w-md text-sm leading-7'>
          {t(
            'Pricing and catalog fields narrow the shortlist. A repeatable prompt set shows whether this model fits your product, language, and conversation length.'
          )}
        </p>
        <div className='mt-6 flex flex-wrap gap-x-6 gap-y-2'>
          <Link
            to='/docs'
            className='text-primary hover:text-primary/80 inline-flex min-h-11 items-center gap-2 text-sm font-semibold transition-colors'
          >
            {t('Read the API quickstart')}
            <ArrowRight aria-hidden='true' className='size-4' />
          </Link>
          <Link
            to='/pricing'
            activeOptions={{ exact: true }}
            className='text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm font-semibold transition-colors'
          >
            {t('Compare all models')}
          </Link>
        </div>
      </div>

      <div className='border-border/50 divide-border/50 divide-y border-y'>
        {faqItems.map((item) => (
          <details key={item.question} className='group'>
            <summary className='focus-visible:ring-ring/40 flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 rounded-md py-4 text-left text-sm font-semibold focus-visible:ring-2 focus-visible:outline-none sm:text-base [&::-webkit-details-marker]:hidden'>
              {item.question}
              <ChevronDown
                aria-hidden='true'
                className='text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180'
              />
            </summary>
            <p className='text-muted-foreground max-w-3xl pb-6 text-sm leading-7'>
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  )
}

function ModelDetailBreadcrumb(props: { modelName: string }) {
  const { t } = useTranslation()

  return (
    <nav aria-label={t('Breadcrumb')} className='mb-4'>
      <ol className='text-muted-foreground flex min-w-0 items-center gap-1 text-xs'>
        <li className='shrink-0'>
          <Link
            to='/'
            className='hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
          >
            {SITE_BRAND}
          </Link>
        </li>
        <li aria-hidden='true' className='shrink-0'>
          <ChevronRight className='size-3.5' />
        </li>
        <li className='shrink-0'>
          <Link
            to='/pricing'
            activeOptions={{ exact: true }}
            className='hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-offset-2'
          >
            {t(PRICING_STRUCTURED_CONTENT.page.breadcrumbName)}
          </Link>
        </li>
        <li aria-hidden='true' className='shrink-0'>
          <ChevronRight className='size-3.5' />
        </li>
        <li
          aria-current='page'
          title={props.modelName}
          className='text-foreground/70 min-w-0 truncate font-mono'
        >
          {props.modelName}
        </li>
      </ol>
    </nav>
  )
}

function ModelDetailsSectionLoadingState() {
  const { t } = useTranslation()

  return (
    <div
      role='status'
      aria-live='polite'
      aria-busy='true'
      className='text-muted-foreground flex min-h-24 items-center justify-center rounded-lg border border-dashed text-sm'
    >
      {t('Loading...')}
    </div>
  )
}

export interface ModelDetailsContentProps {
  model: PricingModel
  groupRatio: Record<string, number>
  usableGroup: Record<string, { desc: string; ratio: number }>
  endpointMap: Record<string, { path?: string; method?: string }>
  autoGroups: string[]
  priceRate: number
  usdExchangeRate: number
  tokenUnit: TokenUnit
  showRechargePrice?: boolean
  /** `page` adds the back link and compare action; the drawer omits them. */
  variant?: ModelDetailsVariant
}

export function ModelDetailsContent(props: ModelDetailsContentProps) {
  const { t } = useTranslation()
  const showRechargePrice = props.showRechargePrice ?? false
  const isDynamic =
    props.model.billing_mode === 'tiered_expr' &&
    Boolean(props.model.billing_expr)

  return (
    <div className='@container/details space-y-6'>
      <ModelDetailsHeader
        model={props.model}
        variant={props.variant ?? 'drawer'}
      />

      <ModelDetailsSection
        id='model-pricing'
        title={t('Pricing')}
        description={t('Base rates and the price you pay in each group.')}
        bodyClassName='space-y-6'
      >
        <ModelDetailsBasePrice
          model={props.model}
          priceRate={props.priceRate}
          usdExchangeRate={props.usdExchangeRate}
          tokenUnit={props.tokenUnit}
          showRechargePrice={showRechargePrice}
        />
        {isDynamic && (
          <DynamicPricingBreakdown billingExpr={props.model.billing_expr} />
        )}
        <ModelDetailsGroupPricing
          model={props.model}
          groupRatio={props.groupRatio}
          usableGroup={props.usableGroup}
          autoGroups={props.autoGroups}
          priceRate={props.priceRate}
          usdExchangeRate={props.usdExchangeRate}
          tokenUnit={props.tokenUnit}
          showRechargePrice={showRechargePrice}
        />
      </ModelDetailsSection>

      <div className='grid items-start gap-6 @3xl/details:grid-cols-2'>
        <ModelDetailsSpecs model={props.model} />
        <ModelDetailsEndpoints
          model={props.model}
          endpointMap={props.endpointMap}
        />
      </div>

      <ModelDetailsSection
        id='model-api'
        title={t('API')}
        description={t('Send a first request to {{modelName}}.', {
          modelName: props.model.model_name,
        })}
        bodyClassName='space-y-6'
      >
        <Suspense fallback={<ModelDetailsSectionLoadingState />}>
          <ModelDetailsApi
            model={props.model}
            endpointMap={props.endpointMap}
          />
        </Suspense>
      </ModelDetailsSection>

      <ModelDetailsSection
        id='model-performance'
        title={t('Performance')}
        description={t('Measured from gateway traffic over the last 24 hours.')}
      >
        <Suspense fallback={<ModelDetailsSectionLoadingState />}>
          <ModelDetailsPerformance model={props.model} />
        </Suspense>
      </ModelDetailsSection>
    </div>
  )
}

// ----------------------------------------------------------------------------
// Drawer & page wrappers
// ----------------------------------------------------------------------------

export interface ModelDetailsDrawerProps extends ModelDetailsContentProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ModelDetailsDrawer(props: ModelDetailsDrawerProps) {
  const { t } = useTranslation()
  const { open, onOpenChange, ...contentProps } = props

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        className={sideDrawerContentClassName(
          'sm:max-w-2xl lg:max-w-3xl xl:max-w-4xl 2xl:max-w-5xl'
        )}
      >
        <SheetHeader className='sr-only'>
          <SheetTitle>{props.model.model_name}</SheetTitle>
          <SheetDescription>{t('Model details')}</SheetDescription>
        </SheetHeader>
        <div className='flex-1 overflow-y-auto px-4 pt-11 pb-5 sm:px-6 sm:pt-12 sm:pb-6'>
          <ModelDetailsContent {...contentProps} />
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function ModelDetails() {
  const { t, i18n } = useTranslation()
  const { modelId } = useParams({ from: '/pricing/$modelId/' })
  const search = useSearch({ from: '/pricing/$modelId/' })
  const systemName = useSystemConfigStore((state) => state.config.systemName)

  const {
    models,
    groupRatio,
    usableGroup,
    endpointMap,
    autoGroups,
    isLoading,
    error: pricingError,
    refetch,
    priceRate,
    usdExchangeRate,
  } = usePricingData()
  const { isRetrying: isRetryingCatalog, retry: retryCatalog } =
    useCatalogRetry(refetch)

  const tokenUnit: TokenUnit =
    search.tokenUnit === 'K' ? 'K' : DEFAULT_TOKEN_UNIT

  const model = useMemo(() => {
    if (!models || !modelId) return null
    return models.find((m) => m.model_name === modelId) || null
  }, [models, modelId])
  const showCatalogFailure = shouldShowCatalogFailure({
    hasError: Boolean(pricingError),
    isRetrying: isRetryingCatalog,
  })

  useEffect(() => {
    const brand = systemName.trim() || DEFAULT_SYSTEM_NAME
    const modelPath = `/pricing/${encodeURIComponent(modelId || '')}`
    if (isLoading && !documentSeoNeedsClientUpdate(modelPath, brand)) {
      return
    }
    let metadata
    if (showCatalogFailure) {
      metadata = resolveModelTerminalSeoMetadata('catalog-error', brand)
    } else if (!isLoading && model) {
      metadata = resolveModelSeoMetadata(model.model_name, brand, {
        providerName: model.vendor_name,
        contextLength: model.context_length,
        capabilities: model.capabilities,
        endpointTypes: model.supported_endpoint_types,
      })
    } else if (!isLoading) {
      metadata = resolveModelTerminalSeoMetadata('not-found', brand)
    } else {
      metadata = resolveSeoMetadata(modelPath, brand)
    }

    applySeoMetadataToDocument(metadata, brand)
  }, [isLoading, model, modelId, showCatalogFailure, systemName])

  const structuredData = useMemo(() => {
    if (!model || showCatalogFailure) return null

    const interfaceLanguage = normalizeInterfaceLanguage(
      i18n.resolvedLanguage || i18n.language
    )
    const contentLanguage = toIntlLocale(interfaceLanguage) || 'en'
    const metadata = resolveModelSeoMetadata(model.model_name, systemName, {
      providerName: model.vendor_name,
      contextLength: model.context_length,
      capabilities: model.capabilities,
      endpointTypes: model.supported_endpoint_types,
    })
    const faqItems = createLocalizedModelDetailFaqItems(
      model.model_name,
      (value, variables) => t(value, variables)
    )
    return createModelDetailStructuredData({
      modelName: model.model_name,
      canonical: metadata.canonical,
      description: t(PRICING_STRUCTURED_CONTENT.modelDetail.description),
      breadcrumbName: t(PRICING_STRUCTURED_CONTENT.page.breadcrumbName),
      language: contentLanguage,
      faqItems,
    })
  }, [
    i18n.language,
    i18n.resolvedLanguage,
    model,
    showCatalogFailure,
    systemName,
    t,
  ])

  const structuredDataOwner = isLoading ? null : (
    <StructuredData id='nexlane-page-structured-data' data={structuredData} />
  )

  if (isLoading && !showCatalogFailure) {
    return (
      <PublicLayout showMainContainer={false}>
        {structuredDataOwner}
        <ModelDetailsLoadingState
          modelName={modelId}
          detailsLabel={t('Model details')}
          loadingLabel={t('Loading...')}
          breadcrumb={<ModelDetailBreadcrumb modelName={modelId} />}
        />
        <Footer />
      </PublicLayout>
    )
  }

  if (showCatalogFailure) {
    return (
      <PublicLayout showMainContainer={false}>
        {structuredDataOwner}
        <ModelDetailsTerminalState
          breadcrumb={<ModelDetailBreadcrumb modelName={modelId} />}
          announce
          title={t('Model catalog temporarily unavailable')}
          description={t(
            'Pricing data could not be loaded. Try again before choosing a model or estimating cost.'
          )}
          actions={
            <>
              <CatalogRetryButton
                className='h-11 w-full min-w-36 sm:w-auto'
                isRetrying={isRetryingCatalog}
                onRetry={() => void retryCatalog()}
              />
              <Link
                to='/pricing'
                activeOptions={{ exact: true }}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-11 w-full sm:w-auto'
                )}
              >
                {t('Back to Models')}
              </Link>
            </>
          }
        />
        <Footer />
      </PublicLayout>
    )
  }

  if (!model) {
    return (
      <PublicLayout showMainContainer={false}>
        {structuredDataOwner}
        <ModelDetailsTerminalState
          breadcrumb={<ModelDetailBreadcrumb modelName={modelId} />}
          title={t('Model not found')}
          description={t("The model you're looking for doesn't exist.")}
          actions={
            <Link
              to='/pricing'
              activeOptions={{ exact: true }}
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-11 w-full sm:w-auto'
              )}
            >
              {t('Back to Models')}
            </Link>
          }
        />
        <Footer />
      </PublicLayout>
    )
  }

  return (
    <PublicLayout showMainContainer={false}>
      {structuredDataOwner}
      <main
        id='main-content'
        tabIndex={-1}
        className='mx-auto w-full max-w-6xl px-4 pt-20 pb-8 outline-none sm:px-6'
      >
        <ModelDetailBreadcrumb modelName={model.model_name} />

        <ModelDetailsContent
          variant='page'
          model={model}
          groupRatio={groupRatio || {}}
          usableGroup={usableGroup || {}}
          autoGroups={autoGroups || []}
          priceRate={priceRate ?? 1}
          usdExchangeRate={usdExchangeRate ?? 1}
          tokenUnit={tokenUnit}
          showRechargePrice={search.rechargePrice ?? false}
          endpointMap={
            (endpointMap as Record<
              string,
              { path?: string; method?: string }
            >) || {}
          }
        />
        <div id='model-compare' className='scroll-mt-24'>
          <ModelComparisonLinks currentModel={model} models={models || []} />
          <ModelDetailsRelated
            currentModel={model}
            models={models || []}
            tokenUnit={tokenUnit}
            priceRate={priceRate ?? 1}
            usdExchangeRate={usdExchangeRate ?? 1}
            showRechargePrice={search.rechargePrice ?? false}
          />
        </div>
        <ModelEvaluationGuide modelName={model.model_name} />
      </main>
      <Footer />
    </PublicLayout>
  )
}
