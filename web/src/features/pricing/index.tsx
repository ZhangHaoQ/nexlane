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
import { Link } from '@tanstack/react-router'
import { ArrowRight, ChevronDown, Loader2 } from 'lucide-react'
import { lazy, Suspense, useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { PublicPageTransition } from '@/components/public-page-transition'
import { StructuredData } from '@/components/structured-data'
import { normalizeInterfaceLanguage, toIntlLocale } from '@/i18n/languages'
import { localizeStructuredFAQItems } from '@/lib/core-page-structured-data'
import {
  createPricingStructuredData,
  PRICING_FAQ_ITEMS,
  PRICING_STRUCTURED_CONTENT,
} from '@/lib/pricing-structured-data'
import { SITE_LANGUAGE } from '@/lib/site-identity'

import {
  applyCatalogFacets,
  countCatalogFacets,
  EMPTY_CATALOG_FACETS,
  type CatalogFacets,
} from './components/catalog-facets'
import { CatalogHighlights } from './components/catalog-highlights'
import { EmptyState } from './components/empty-state'
import { FeaturedCarousel } from './components/featured-carousel'
import { CatalogLoadingSkeleton } from './components/loading-skeleton'
import { ModelCardGrid } from './components/model-card-grid'
import {
  PricingSidebar,
  type PricingSidebarProps,
} from './components/pricing-sidebar'
import { PricingToolbar } from './components/pricing-toolbar'
import { PricingUnavailable } from './components/pricing-unavailable'
import { SearchBar } from './components/search-bar'
import { VIEW_MODES } from './constants'
import { useCatalogRetry } from './hooks/use-catalog-retry'
import { useFilters } from './hooks/use-filters'
import { usePricingData } from './hooks/use-pricing-data'
import { shouldShowCatalogFailure } from './lib/catalog-retry'

const ModelDetailsDrawer = lazy(() =>
  import('./components/model-details').then((module) => ({
    default: module.ModelDetailsDrawer,
  }))
)
const PricingTable = lazy(() =>
  import('./components/pricing-table').then((module) => ({
    default: module.PricingTable,
  }))
)

export function Pricing() {
  const { t, i18n } = useTranslation()
  const [selectedModelName, setSelectedModelName] = useState<string | null>(
    null
  )
  const pricingFaqItems = localizeStructuredFAQItems(
    PRICING_FAQ_ITEMS,
    (value) => t(value)
  )
  const faqLanguage =
    toIntlLocale(
      normalizeInterfaceLanguage(i18n.resolvedLanguage || i18n.language)
    ) || 'en'
  const {
    models,
    vendors,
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
  const showCatalogFailure = shouldShowCatalogFailure({
    hasError: Boolean(pricingError),
    isRetrying: isRetryingCatalog,
  })
  const preserveServerStructuredData =
    isLoading && !showCatalogFailure && faqLanguage === SITE_LANGUAGE

  const {
    searchInput,
    sortBy,
    vendorFilter,
    groupFilter,
    quotaTypeFilter,
    endpointTypeFilter,
    tagFilter,
    tokenUnit,
    viewMode,
    showRechargePrice,
    setSearchInput,
    setSortBy,
    setVendorFilter,
    setQuotaTypeFilter,
    setEndpointTypeFilter,
    setTagFilter,
    setTokenUnit,
    setViewMode,
    setShowRechargePrice,
    filteredModels: routeFilteredModels,
    hasActiveFilters: hasRouteFilters,
    activeFilterCount: routeFilterCount,
    availableTags,
    clearFilters: clearRouteFilters,
    clearSearch,
  } = useFilters(models || [])
  const [facets, setFacets] = useState<CatalogFacets>(EMPTY_CATALOG_FACETS)
  const filteredModels = useMemo(
    () => applyCatalogFacets(routeFilteredModels, facets),
    [routeFilteredModels, facets]
  )
  const facetCount = countCatalogFacets(facets)
  const hasActiveFilters = hasRouteFilters || facetCount > 0
  const activeFilterCount = routeFilterCount + facetCount
  const clearFilters = useCallback(() => {
    clearRouteFilters()
    setFacets(EMPTY_CATALOG_FACETS)
  }, [clearRouteFilters])

  const structuredData = createPricingStructuredData(
    pricingFaqItems,
    faqLanguage,
    showCatalogFailure ? [] : filteredModels.map((model) => model.model_name),
    {
      name: t(PRICING_STRUCTURED_CONTENT.page.name),
      description: t(PRICING_STRUCTURED_CONTENT.page.description),
      breadcrumbName: t(PRICING_STRUCTURED_CONTENT.page.breadcrumbName),
    }
  )

  const handleModelClick = useCallback((modelName: string) => {
    setSelectedModelName(modelName)
  }, [])

  const selectedModel = useMemo(
    () =>
      selectedModelName
        ? (models || []).find(
            (model) => model.model_name === selectedModelName
          ) || null
        : null,
    [models, selectedModelName]
  )

  const handleClearAll = useCallback(() => {
    clearFilters()
    clearSearch()
  }, [clearFilters, clearSearch])

  const showCatalogCount = !isLoading && !showCatalogFailure

  const sidebarProps: PricingSidebarProps = {
    quotaTypeFilter,
    endpointTypeFilter,
    vendorFilter,
    tagFilter,
    onQuotaTypeChange: setQuotaTypeFilter,
    onEndpointTypeChange: setEndpointTypeFilter,
    onVendorChange: setVendorFilter,
    onTagChange: setTagFilter,
    facets,
    onFacetsChange: setFacets,
    vendors: vendors || [],
    tags: availableTags,
    models: models || [],
    hasActiveFilters,
    onClearFilters: clearFilters,
  }

  const renderPricingContent = () => {
    if (filteredModels.length === 0) {
      return (
        <EmptyState
          searchQuery={searchInput}
          hasActiveFilters={hasActiveFilters}
          onClearFilters={handleClearAll}
        />
      )
    }

    if (viewMode === VIEW_MODES.CARD) {
      return (
        <ModelCardGrid
          models={filteredModels}
          onModelClick={handleModelClick}
          priceRate={priceRate}
          usdExchangeRate={usdExchangeRate}
          tokenUnit={tokenUnit}
          showRechargePrice={showRechargePrice}
          selectedGroup={groupFilter}
        />
      )
    }

    return (
      <Suspense fallback={<PricingViewLoadingFallback />}>
        <PricingTable
          models={filteredModels}
          priceRate={priceRate}
          usdExchangeRate={usdExchangeRate}
          tokenUnit={tokenUnit}
          showRechargePrice={showRechargePrice}
          selectedGroup={groupFilter}
          onModelClick={handleModelClick}
        />
      </Suspense>
    )
  }

  return (
    <PublicLayout showMainContainer={false} headerProps={{ fullWidth: true }}>
      <main id='main-content' tabIndex={-1} className='relative outline-none'>
        <StructuredData
          id='nexlane-page-structured-data'
          data={structuredData}
          preserveExisting={preserveServerStructuredData}
        />
        <PublicPageTransition className='relative w-full pt-16'>
          <div className='mx-auto w-full max-w-[1720px] px-4 pb-8 sm:px-6 sm:pb-10 xl:px-10'>
            <header className='grid gap-6 pt-8 sm:pt-10 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-10'>
              <div className='flex min-w-0 flex-col'>
                <h1 className='text-[2rem] leading-tight font-bold tracking-tight'>
                  {t('Models')}
                </h1>
                {showCatalogCount ? (
                  <p className='text-muted-foreground mt-1 text-base tabular-nums'>
                    {t('{{count}} models', { count: models?.length || 0 })}
                  </p>
                ) : null}
                <Link
                  to='/llm-cost-calculator'
                  className='text-primary hover:text-primary/80 group mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium transition-colors'
                >
                  {t('LLM cost calculator')}
                  <ArrowRight
                    aria-hidden='true'
                    className='size-4 shrink-0 transition-transform group-hover:translate-x-0.5'
                  />
                </Link>
                {!showCatalogFailure ? (
                  <SearchBar
                    value={searchInput}
                    onChange={setSearchInput}
                    onClear={clearSearch}
                    placeholder={t('Search models...')}
                    controls='model-results'
                    describedBy='model-results-status'
                    className='mt-4 w-full xl:mt-auto'
                  />
                ) : null}
              </div>
              {isLoading && !showCatalogFailure ? (
                <div
                  aria-hidden='true'
                  className='bg-muted/50 h-56 animate-pulse rounded-2xl motion-reduce:animate-none'
                />
              ) : null}
              {!isLoading && !showCatalogFailure ? (
                <div className='grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]'>
                  <FeaturedCarousel
                    models={models || []}
                    tokenUnit={tokenUnit}
                    showRechargePrice={showRechargePrice}
                    priceRate={priceRate ?? 1}
                    usdExchangeRate={usdExchangeRate ?? 1}
                  />
                  <CatalogHighlights
                    models={models || []}
                    vendors={vendors || []}
                    tokenUnit={tokenUnit}
                    showRechargePrice={showRechargePrice}
                    priceRate={priceRate ?? 1}
                    usdExchangeRate={usdExchangeRate ?? 1}
                    onVendorSelect={setVendorFilter}
                    className='grid-cols-2 lg:h-56 lg:grid-cols-1'
                  />
                </div>
              ) : null}
            </header>

            <div className='pt-6 xl:grid xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-10'>
              <div className='hidden xl:block'>
                {!isLoading && !showCatalogFailure ? (
                  <PricingSidebar
                    {...sidebarProps}
                    className='hover-scrollbar sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto pb-6'
                  />
                ) : null}
              </div>
              <section
                id='model-catalog'
                tabIndex={-1}
                aria-labelledby='model-catalog-title'
                aria-busy={isLoading || isRetryingCatalog}
                className='focus-visible:ring-ring/40 focus-visible:ring-offset-background min-w-0 scroll-mt-24 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-4'
              >
                <h2 id='model-catalog-title' className='sr-only'>
                  {t('Model catalog')}
                </h2>
                {isLoading && !showCatalogFailure ? (
                  <p id='model-results-status' className='sr-only'>
                    {t('Loading...')}
                  </p>
                ) : null}
                {showCatalogFailure ? (
                  <p id='model-results-status' className='sr-only'>
                    {t('Model catalog temporarily unavailable')}
                  </p>
                ) : null}
                <div
                  id='model-results'
                  role='region'
                  aria-labelledby='model-catalog-title model-results-status'
                  tabIndex={-1}
                  className='grid gap-6 outline-none'
                >
                  {isLoading && !showCatalogFailure && (
                    <CatalogLoadingSkeleton viewMode={viewMode} />
                  )}
                  {showCatalogFailure && (
                    <div>
                      <PricingUnavailable
                        isRetrying={isRetryingCatalog}
                        onRetry={() => void retryCatalog()}
                      />
                    </div>
                  )}
                  {!isLoading && !showCatalogFailure && (
                    <div className='min-w-0 space-y-4'>
                      <PricingToolbar
                        filteredCount={filteredModels.length}
                        totalCount={models?.length}
                        sortBy={sortBy}
                        onSortChange={setSortBy}
                        tokenUnit={tokenUnit}
                        onTokenUnitChange={setTokenUnit}
                        showRechargePrice={showRechargePrice}
                        onRechargePriceChange={setShowRechargePrice}
                        viewMode={viewMode}
                        onViewModeChange={setViewMode}
                        facets={facets}
                        onFacetsChange={setFacets}
                        models={models || []}
                        isResultSetFiltered={
                          hasActiveFilters || Boolean(searchInput.trim())
                        }
                        activeFilterCount={activeFilterCount}
                        sidebar={sidebarProps}
                      />

                      {renderPricingContent()}
                    </div>
                  )}
                </div>
              </section>
            </div>

            {selectedModel && (
              <Suspense fallback={<ModelDetailsLoadingFallback />}>
                <ModelDetailsDrawer
                  open={Boolean(selectedModel)}
                  onOpenChange={(open) => {
                    if (!open) setSelectedModelName(null)
                  }}
                  model={selectedModel}
                  groupRatio={groupRatio || {}}
                  usableGroup={usableGroup || {}}
                  endpointMap={
                    (endpointMap as Record<
                      string,
                      { path?: string; method?: string }
                    >) || {}
                  }
                  autoGroups={autoGroups || []}
                  priceRate={priceRate ?? 1}
                  usdExchangeRate={usdExchangeRate ?? 1}
                  tokenUnit={tokenUnit}
                  showRechargePrice={showRechargePrice}
                />
              </Suspense>
            )}

            <section
              aria-labelledby='pricing-guide-title'
              className='border-border/50 mx-auto mt-16 max-w-5xl border-y py-12 sm:mt-20 sm:py-16'
            >
              <h2
                id='pricing-guide-title'
                className='font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight'
              >
                {t('How to compare LLM API pricing for conversation products')}
              </h2>
              <p className='text-muted-foreground mt-4 max-w-3xl text-sm leading-7 sm:text-base'>
                {t(
                  'Token price is only one part of model cost. A useful comparison also considers output length, context size, cache pricing, retries, latency, and whether the model delivers the output quality your users expect.'
                )}
              </p>
              <div className='mt-10 grid gap-8 md:grid-cols-3'>
                <div>
                  <h3 className='font-semibold'>
                    {t('Compare the same units')}
                  </h3>
                  <p className='text-muted-foreground mt-2 text-sm leading-6'>
                    {t(
                      'Review input and output cost per million tokens, plus cache, request, image, or tool charges when a model exposes them.'
                    )}
                  </p>
                </div>
                <div>
                  <h3 className='font-semibold'>
                    {t('Test realistic conversations')}
                  </h3>
                  <p className='text-muted-foreground mt-2 text-sm leading-6'>
                    {t(
                      'Use your own system prompt, target language, and expected request length. Short benchmark prompts can hide repetition and quality drops on long inputs.'
                    )}
                  </p>
                </div>
                <div>
                  <h3 className='font-semibold'>
                    {t('Measure cost per useful session')}
                  </h3>
                  <p className='text-muted-foreground mt-2 text-sm leading-6'>
                    {t(
                      'Track the full conversation, including retries and long outputs, rather than choosing a model from the lowest headline token price alone.'
                    )}
                  </p>
                </div>
              </div>
              <Link
                to='/docs'
                className='group text-primary hover:text-primary/80 mt-8 inline-flex min-h-11 items-center gap-2 text-sm font-semibold transition-colors'
              >
                {t('Send your first API request')}
                <ArrowRight
                  aria-hidden='true'
                  className='size-4 transition-transform group-hover:translate-x-0.5'
                />
              </Link>
            </section>

            <section
              aria-labelledby='pricing-faq-title'
              className='mx-auto mt-16 max-w-5xl sm:mt-20'
            >
              <div className='max-w-2xl'>
                <h2
                  id='pricing-faq-title'
                  className='font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-bold tracking-tight text-balance'
                >
                  {t('AI model API pricing questions')}
                </h2>
                <p className='text-muted-foreground mt-4 text-sm leading-7 sm:text-base'>
                  {t(
                    'Use the listed price components to estimate a complete conversation, then confirm the result with your own prompts and usage records.'
                  )}
                </p>
              </div>
              <div className='border-border/50 mt-10 divide-y border-y'>
                {pricingFaqItems.map((item) => (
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
          </div>
        </PublicPageTransition>
      </main>
      <Footer />
    </PublicLayout>
  )
}

function ModelDetailsLoadingFallback() {
  const { t } = useTranslation()

  return (
    <div
      role='status'
      aria-live='polite'
      className='bg-popover text-popover-foreground fixed top-20 right-4 z-50 flex min-h-11 items-center gap-2 rounded-lg border px-4 py-2 text-sm shadow-lg'
    >
      <Loader2
        aria-hidden='true'
        className='size-4 animate-spin motion-reduce:animate-none'
      />
      {t('Loading...')}
    </div>
  )
}

function PricingViewLoadingFallback() {
  const { t } = useTranslation()

  return (
    <div
      role='status'
      aria-live='polite'
      aria-busy='true'
      className='text-muted-foreground flex min-h-40 items-center justify-center gap-2 rounded-lg border text-sm'
    >
      <Loader2
        aria-hidden='true'
        className='size-4 animate-spin motion-reduce:animate-none'
      />
      {t('Loading...')}
    </div>
  )
}
