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
import { lazy, Suspense, useCallback, useEffect, useRef } from 'react'

import { Footer } from '@/components/layout/components/footer'
import { PublicLayout } from '@/components/layout/components/public-layout'
import { useTheme } from '@/context/theme-provider'
import { usePublicModuleLinkPolicy } from '@/hooks/use-public-module-link-policy'
import { isLikelyHtml } from '@/lib/content-format'
import { useAuthStore } from '@/stores/auth-store'

import {
  CTA,
  ConversationPlatform,
  ConversationProof,
  FAQ,
  Features,
  Hero,
  HowItWorks,
} from './components'
import { HomeLoadingState } from './components/home-loading-state'
import { useHomePageContent } from './hooks'
import {
  HOME_MARKETING_LANGUAGE,
  useHomeTranslation,
} from './use-home-translation'

const RichContent = lazy(() =>
  import('@/components/rich-content').then((module) => ({
    default: module.RichContent,
  }))
)

export function Home() {
  const { i18n, t } = useHomeTranslation()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const { resolvedTheme } = useTheme()
  const { auth } = useAuthStore()
  const isAuthenticated = !!auth.user
  const { content, isLoaded, isUrl } = useHomePageContent()
  const pricingLinkPolicy = usePublicModuleLinkPolicy('pricing')

  const syncIframePreferences = useCallback(() => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { themeMode: resolvedTheme },
        '*'
      )
      iframeRef.current?.contentWindow?.postMessage(
        { lang: i18n.language },
        '*'
      )
    } catch {
      // Cross-origin frames may reject access while navigating.
    }
  }, [i18n.language, resolvedTheme])

  useEffect(() => {
    if (isUrl) {
      syncIframePreferences()
    }
  }, [isUrl, syncIframePreferences])

  useEffect(() => {
    if (!content) return
    document.head.querySelector('#lakelm-page-structured-data')?.remove()
  }, [content])

  if (!isLoaded) {
    return (
      <PublicLayout
        showMainContainer={false}
        headerProps={{
          showLanguageSwitcher: false,
          translationLanguage: HOME_MARKETING_LANGUAGE,
        }}
      >
        <HomeLoadingState
          heading={`${t('Reliable AI models.')} ${t('Practical API pricing.')}`}
          intro={t(
            'Compare current token rates, choose the right model for each workload, and manage API keys, usage, and billing in one place.'
          )}
          loadingLabel={t('Loading...')}
        />
      </PublicLayout>
    )
  }

  if (content) {
    if (isUrl) {
      return (
        <PublicLayout showMainContainer={false}>
          {/*
            allow-top-navigation-by-user-activation: the custom home page URL is
            admin-configured (trusted); this lets its target="_top" nav/menu links
            navigate the top-level window on user click. The default sandbox blocks
            this on desktop, while some mobile browsers allow it via allow-popups,
            causing inconsistent behavior. This token only permits user-activated
            top-level navigation and does NOT grant same-origin access.
          */}
          <main id='main-content' tabIndex={-1} className='outline-none'>
            <iframe
              ref={iframeRef}
              src={content}
              className='h-screen w-full border-none'
              title={t('Custom Home Page')}
              sandbox='allow-forms allow-popups allow-popups-to-escape-sandbox allow-scripts allow-top-navigation-by-user-activation'
              onLoad={syncIframePreferences}
            />
          </main>
        </PublicLayout>
      )
    }

    const contentIsHtml = isLikelyHtml(content)

    if (contentIsHtml) {
      return (
        <PublicLayout showMainContainer={false}>
          <main id='main-content' tabIndex={-1} className='outline-none'>
            <Suspense
              fallback={
                <div
                  role='status'
                  className='text-muted-foreground flex min-h-screen items-center justify-center'
                >
                  {t('Loading...')}
                </div>
              }
            >
              <RichContent
                mode='html'
                htmlVariant='isolated'
                content={content}
                className='custom-home-content'
              />
            </Suspense>
          </main>
        </PublicLayout>
      )
    }

    return (
      <PublicLayout>
        <div className='mx-auto max-w-6xl px-4 py-8'>
          <Suspense
            fallback={
              <div
                role='status'
                className='text-muted-foreground flex min-h-40 items-center justify-center'
              >
                {t('Loading...')}
              </div>
            }
          >
            <RichContent
              mode='markdown'
              content={content}
              className='custom-home-content'
            />
          </Suspense>
        </div>
      </PublicLayout>
    )
  }

  return (
    <PublicLayout
      showMainContainer={false}
      headerProps={{
        showLanguageSwitcher: false,
        translationLanguage: HOME_MARKETING_LANGUAGE,
      }}
    >
      <main id='main-content' tabIndex={-1} className='outline-none'>
        <Hero
          isAuthenticated={isAuthenticated}
          pricingLinkPolicy={pricingLinkPolicy}
        />
        <ConversationProof />
        <ConversationPlatform />
        <Features />
        <HowItWorks pricingLinkPolicy={pricingLinkPolicy} />
        <FAQ />
        <CTA
          isAuthenticated={isAuthenticated}
          pricingLinkPolicy={pricingLinkPolicy}
        />
      </main>
      <Footer translationLanguage={HOME_MARKETING_LANGUAGE} />
    </PublicLayout>
  )
}
