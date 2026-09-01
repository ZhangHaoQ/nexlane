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
import { PUBLIC_PRODUCT_SCENARIOS } from '@/lib/public-product-scenarios'
import { SITE_LANGUAGE } from '@/lib/site-identity'

import { EmptyState } from './components/empty-state'
import { CatalogLoadingSkeleton } from './components/loading-skeleton'
import { ModelCardGrid } from './components/model-card-grid'
import { PricingSidebar } from './components/pricing-sidebar'
import { PricingToolbar } from './components/pricing-toolbar'
import { PricingUnavailable } from './components/pricing-unavailable'
import { SearchBar } from './components/search-bar'
import { EXCLUDED_GROUPS, VIEW_MODES } from './constants'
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
    setGroupFilter,
    setQuotaTypeFilter,
    setEndpointTypeFilter,
    setTagFilter,
    setTokenUnit,
    setViewMode,
    setShowRechargePrice,
    filteredModels,
    hasActiveFilters,
    activeFilterCount,
    availableTags,
    clearFilters,
    clearSearch,
  } = useFilters(models || [])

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

  const availableGroups = useMemo(
    () =>
      Object.keys(usableGroup || {}).filter(
        (g) => !EXCLUDED_GROUPS.includes(g)
      ),
    [usableGroup]
  )

  const handleClearAll = useCallback(() => {
    clearFilters()
    clearSearch()
  }, [clearFilters, clearSearch])

  let catalogStatusText = t(
    'This site currently has {{count}} models enabled',
    {
      count: models?.length || 0,
    }
  )
  if (isLoading && !showCatalogFailure) {
    catalogStatusText = t('Loading...')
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
    <PublicLayout showMainContainer={false}>
      <main id='main-content' tabIndex={-1} className='relative outline-none'>
        <StructuredData
          id='lakelm-page-structured-data'
          data={structuredData}
          preserveExisting={preserveServerStructuredData}
        />
        <div
          aria-hidden
          className='pointer-events-none absolute inset-x-0 top-0 h-[600px] opacity-20 dark:opacity-[0.10]'
          style={{
            background: [
              'radial-gradient(ellipse 60% 50% at 20% 20%, oklch(0.72 0.18 250 / 80%) 0%, transparent 70%)',
              'radial-gradient(ellipse 50% 40% at 80% 15%, oklch(0.65 0.15 200 / 60%) 0%, transparent 70%)',
              'radial-gradient(ellipse 40% 35% at 50% 70%, oklch(0.70 0.12 280 / 40%) 0%, transparent 70%)',
            ].join(', '),
            maskImage:
              'linear-gradient(to bottom, black 40%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, black 40%, transparent 100%)',
          }}
        />
        <PublicPageTransition className='relative mx-auto w-full max-w-[1800px] px-3 pt-16 pb-8 sm:px-6 sm:pt-20 sm:pb-10 xl:px-8'>
          <header className='mx-auto mb-5 max-w-3xl pt-5 text-center sm:mb-10 sm:pt-10'>
            <h1 className='text-[clamp(2rem,5.5vw,3.5rem)] leading-[1.15] font-bold tracking-tight'>
              {t('AI Model Pricing')}
            </h1>
            {!showCatalogFailure ? (
              <p className='text-muted-foreground mt-3 text-sm sm:mt-4 sm:text-base'>
                {catalogStatusText}
              </p>
            ) : null}
            <p className='text-muted-foreground mx-auto mt-2 max-w-2xl text-sm leading-6'>
              {t(
                'Compare input and output token pricing, providers, endpoints, and capabilities for roleplay, character chat, AI companion, and general language-model workloads.'
              )}
            </p>
            {!showCatalogFailure ? (
              <SearchBar
                value={searchInput}
                onChange={setSearchInput}
                onClear={clearSearch}
                placeholder={t(
                  'Search model name, provider, endpoint, or tag...'
                )}
                controls='model-results'
                describedBy='model-results-status'
                className='mx-auto mt-4 max-w-2xl sm:mt-6'
              />
            ) : null}
            <Link
              to='/llm-cost-calculator'
              className='text-muted-foreground hover:text-foreground group mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium transition-colors'
            >
              {t('Estimate monthly cost from your traffic')}
              <ArrowRight
                aria-hidden='true'
                className='size-4 transition-transform group-hover:translate-x-0.5'
              />
            </Link>
          </header>

          <section
            aria-labelledby='scenario-guide-title'
            className='border-border/50 mx-auto mb-10 max-w-5xl border-y sm:mb-14'
          >
            <div className='border-border/50 grid gap-4 border-b py-6 sm:grid-cols-[1fr_auto] sm:items-end'>
              <div>
                <h2
                  id='scenario-guide-title'
                  className='text-xl font-semibold tracking-tight sm:text-2xl'
                >
                  {t('Start with the behavior your product needs')}
                </h2>
                <p className='text-muted-foreground mt-2 max-w-2xl text-sm leading-6'>
                  {t(
                    'Token price matters, but the lowest price is not the lowest cost when a session needs retries or loses the character.'
                  )}
                </p>
              </div>
              <a
                href='#model-catalog'
                className='text-primary hover:text-primary/80 focus-visible:ring-ring/40 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none'
              >
                {t('Jump to model catalog')}
                <ArrowRight aria-hidden='true' className='size-4 rotate-90' />
              </a>
            </div>
            <div className='divide-border/50 grid md:grid-cols-3 md:divide-x'>
              {PUBLIC_PRODUCT_SCENARIOS.map((scenario) => {
                const scenarioId = scenario.href.slice(1)

                return (
                  <Link
                    key={scenario.href}
                    to={scenario.href}
                    aria-labelledby={`${scenarioId}-guide-link-title`}
                    aria-describedby={`${scenarioId}-guide-link-description`}
                    className='group focus-visible:ring-ring/40 block rounded-md py-6 first:pl-0 last:pr-0 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset md:px-6'
                  >
                    <h3
                      id={`${scenarioId}-guide-link-title`}
                      className='group-hover:text-primary inline-flex min-h-11 items-center gap-2 text-sm font-semibold transition-colors'
                    >
                      {t(scenario.linkLabel)}
                      <ArrowRight
                        aria-hidden='true'
                        className='size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none'
                      />
                    </h3>
                    <p
                      id={`${scenarioId}-guide-link-description`}
                      className='text-muted-foreground mt-2 text-sm leading-6'
                    >
                      {t(scenario.description)}
                    </p>
                    <div className='mt-4 flex flex-wrap gap-2'>
                      {scenario.priorities.map((priority) => (
                        <span
                          key={priority}
                          className='border-border/60 bg-muted/25 text-muted-foreground rounded-full border px-2.5 py-1 text-sm'
                        >
                          {t(priority)}
                        </span>
                      ))}
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>

          <section
            id='model-catalog'
            tabIndex={-1}
            aria-labelledby='model-catalog-title'
            aria-busy={isLoading || isRetryingCatalog}
            className='focus-visible:ring-ring/40 focus-visible:ring-offset-background scroll-mt-24 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-offset-4'
          >
            <h2
              id='model-catalog-title'
              className='mb-4 text-xl font-semibold tracking-tight sm:text-2xl'
            >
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
              className='grid gap-4 outline-none xl:grid-cols-[330px_minmax(0,1fr)]'
            >
              {isLoading && !showCatalogFailure && (
                <CatalogLoadingSkeleton viewMode={viewMode} />
              )}
              {showCatalogFailure && (
                <div className='xl:col-span-2'>
                  <PricingUnavailable
                    isRetrying={isRetryingCatalog}
                    onRetry={() => void retryCatalog()}
                  />
                </div>
              )}
              {!isLoading && !showCatalogFailure && (
                <>
                  <PricingSidebar
                    quotaTypeFilter={quotaTypeFilter}
                    endpointTypeFilter={endpointTypeFilter}
                    vendorFilter={vendorFilter}
                    groupFilter={groupFilter}
                    tagFilter={tagFilter}
                    onQuotaTypeChange={setQuotaTypeFilter}
                    onEndpointTypeChange={setEndpointTypeFilter}
                    onVendorChange={setVendorFilter}
                    onGroupChange={setGroupFilter}
                    onTagChange={setTagFilter}
                    vendors={vendors || []}
                    groups={availableGroups}
                    groupRatios={groupRatio}
                    tags={availableTags}
                    models={models || []}
                    hasActiveFilters={hasActiveFilters}
                    onClearFilters={clearFilters}
                    className='hover-scrollbar sticky top-4 hidden max-h-[calc(100dvh-2rem)] self-start overflow-y-auto xl:block'
                  />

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
                      quotaTypeFilter={quotaTypeFilter}
                      endpointTypeFilter={endpointTypeFilter}
                      vendorFilter={vendorFilter}
                      groupFilter={groupFilter}
                      tagFilter={tagFilter}
                      onQuotaTypeChange={setQuotaTypeFilter}
                      onEndpointTypeChange={setEndpointTypeFilter}
                      onVendorChange={setVendorFilter}
                      onGroupChange={setGroupFilter}
                      onTagChange={setTagFilter}
                      vendors={vendors || []}
                      groups={availableGroups}
                      groupRatios={groupRatio}
                      tags={availableTags}
                      models={models || []}
                      hasActiveFilters={hasActiveFilters}
                      isResultSetFiltered={
                        hasActiveFilters || Boolean(searchInput.trim())
                      }
                      activeFilterCount={activeFilterCount}
                      onClearFilters={clearFilters}
                    />

                    {renderPricingContent()}
                  </div>
                </>
              )}
            </div>
          </section>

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
              className='text-2xl font-bold tracking-tight sm:text-3xl'
            >
              {t('How to compare LLM API pricing for conversation products')}
            </h2>
            <p className='text-muted-foreground mt-4 max-w-3xl text-sm leading-7 sm:text-base'>
              {t(
                'Token price is only one part of model cost. A useful comparison also considers output length, context size, cache pricing, retries, latency, and whether the model can maintain the character and writing quality your users expect.'
              )}
            </p>
            <div className='mt-10 grid gap-8 md:grid-cols-3'>
              <div>
                <h3 className='font-semibold'>{t('Compare the same units')}</h3>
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
                    'Use your own system prompt, persona, target language, and expected session length. Short benchmark prompts can hide repetition and character drift.'
                  )}
                </p>
              </div>
              <div>
                <h3 className='font-semibold'>
                  {t('Measure cost per useful session')}
                </h3>
                <p className='text-muted-foreground mt-2 text-sm leading-6'>
                  {t(
                    'Track the full conversation, including retries and long outputs, rather than choosing a roleplay model from the lowest headline token price alone.'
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
                className='text-2xl font-bold tracking-tight text-balance sm:text-3xl'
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
