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
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  DeferredPublicLanguageSwitcher,
  DeferredPublicNotificationPopover,
  DeferredPublicThemeSwitch,
} from '@/components/deferred-public-controls'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useNotifications } from '@/hooks/use-notifications'
import { useSystemConfig } from '@/hooks/use-system-config'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { toIntlLocale } from '@/i18n/languages'
import { DEFAULT_LOGO } from '@/lib/constants'
import { getPublicAppLinkRel } from '@/lib/seo'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import type { TopNavLink } from '../types'
import { HeaderLogo } from './header-logo'

const ProfileDropdown = lazy(() =>
  import('@/components/profile-dropdown').then((module) => ({
    default: module.ProfileDropdown,
  }))
)

const Dialog = lazy(() =>
  import('@/components/dialog').then((module) => ({
    default: module.Dialog,
  }))
)

const AUTH_PROMPT_SECONDS = 5
const MOBILE_NAVIGATION_ID = 'public-mobile-navigation'
const DESKTOP_NAVIGATION_QUERY = '(min-width: 1024px)'
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

type AuthPromptTarget = {
  title: string
  href: string
}

export interface PublicHeaderProps {
  navLinks?: TopNavLink[]
  mobileLinks?: TopNavLink[]
  navContent?: React.ReactNode
  showThemeSwitch?: boolean
  showLanguageSwitcher?: boolean
  logo?: React.ReactNode
  siteName?: string
  homeUrl?: string
  leftContent?: React.ReactNode
  rightContent?: React.ReactNode
  showNavigation?: boolean
  showAuthButtons?: boolean
  showNotifications?: boolean
  translationLanguage?: string
  className?: string
}

export function PublicHeader(props: PublicHeaderProps) {
  const {
    navLinks,
    showThemeSwitch = true,
    showLanguageSwitcher = true,
    logo: customLogo,
    siteName: customSiteName,
    homeUrl = '/',
    showAuthButtons = true,
    showNotifications = true,
    translationLanguage,
  } = props

  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [authPromptTarget, setAuthPromptTarget] =
    useState<AuthPromptTarget | null>(null)
  const [authPromptSecondsLeft, setAuthPromptSecondsLeft] =
    useState(AUTH_PROMPT_SECONDS)
  const mobileMenuRef = useRef<HTMLDivElement>(null)
  const mobileMenuScrollRef = useRef<HTMLDivElement>(null)
  const mobileMenuToggleRef = useRef<HTMLButtonElement>(null)
  const { auth } = useAuthStore()
  const {
    systemName,
    logo: systemLogo,
    loading,
    logoLoaded,
  } = useSystemConfig()
  const dynamicLinks = useTopNavLinks(translationLanguage)
  const notifications = useNotifications()
  const routerState = useRouterState()
  const pathname = routerState.location.pathname
  const displayLanguageSwitcher = showLanguageSwitcher
  const translate = useCallback(
    (key: string, options?: Record<string, string | number>) =>
      translationLanguage
        ? t(key, { ...options, lng: translationLanguage })
        : t(key, options),
    [t, translationLanguage]
  )

  const user = auth.user
  const isAuthenticated = !!user
  const displaySiteName = customSiteName || systemName
  const links = navLinks ?? dynamicLinks
  const closeMobileMenu = useCallback((restoreFocus = false) => {
    setMobileOpen(false)
    if (restoreFocus) {
      window.requestAnimationFrame(() => mobileMenuToggleRef.current?.focus())
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    if (mobileOpen && mobileMenuScrollRef.current) {
      mobileMenuScrollRef.current.scrollTop = 0
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  useEffect(() => {
    const desktopMedia = window.matchMedia(DESKTOP_NAVIGATION_QUERY)
    const closeMenuOnDesktop = () => {
      if (desktopMedia.matches) {
        setMobileOpen(false)
      }
    }

    closeMenuOnDesktop()
    desktopMedia.addEventListener('change', closeMenuOnDesktop)
    return () => desktopMedia.removeEventListener('change', closeMenuOnDesktop)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return

    const backgroundElements = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-public-header], #main-content, footer'
      ),
    ]
    const previousInertStates = backgroundElements.map((element) => ({
      element,
      wasInert: element.hasAttribute('inert'),
    }))

    backgroundElements.forEach((element) => element.setAttribute('inert', ''))

    const getFocusableElements = () => {
      const currentMenu = mobileMenuRef.current
      return currentMenu
        ? [
            ...currentMenu.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
          ].filter(
            (element) =>
              element.tabIndex >= 0 &&
              element.getAttribute('aria-disabled') !== 'true'
          )
        : []
    }

    const handleMenuKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMobileMenu(true)
        return
      }

      if (event.key !== 'Tab') return

      const focusableElements = getFocusableElements()
      const firstElement = focusableElements[0]
      const lastElement = focusableElements.at(-1)
      if (!firstElement || !lastElement) {
        event.preventDefault()
        return
      }

      if (!mobileMenuRef.current?.contains(document.activeElement)) {
        event.preventDefault()
        firstElement.focus()
      } else if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    window.addEventListener('keydown', handleMenuKeyDown)
    return () => {
      window.removeEventListener('keydown', handleMenuKeyDown)
      previousInertStates.forEach(({ element, wasInert }) => {
        if (!wasInert) {
          element.removeAttribute('inert')
        }
      })
    }
  }, [closeMobileMenu, mobileOpen])

  useEffect(() => {
    if (!authPromptTarget) return

    const intervalId = window.setInterval(() => {
      setAuthPromptSecondsLeft((seconds) => Math.max(seconds - 1, 0))
    }, 1000)

    const timeoutId = window.setTimeout(() => {
      const redirect = authPromptTarget.href
      setAuthPromptTarget(null)
      navigate({ to: '/sign-in', search: { redirect } })
    }, AUTH_PROMPT_SECONDS * 1000)

    return () => {
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [authPromptTarget, navigate])

  const closeAuthPrompt = useCallback(() => {
    setAuthPromptTarget(null)
    setAuthPromptSecondsLeft(AUTH_PROMPT_SECONDS)
  }, [])

  const navigateToSignIn = useCallback(() => {
    const redirect = authPromptTarget?.href || '/'
    setAuthPromptTarget(null)
    navigate({ to: '/sign-in', search: { redirect } })
  }, [authPromptTarget?.href, navigate])

  const handleNavLinkClick = useCallback(
    (
      event: React.MouseEvent<HTMLAnchorElement>,
      link: TopNavLink,
      closeMobile = false
    ) => {
      if (link.disabled) {
        event.preventDefault()
        return
      }

      if (link.requiresAuth) {
        event.preventDefault()
        if (closeMobile) {
          setMobileOpen(false)
        }
        setAuthPromptSecondsLeft(AUTH_PROMPT_SECONDS)
        setAuthPromptTarget({
          title: translate(link.title),
          href: link.href,
        })
        return
      }

      if (closeMobile) {
        setMobileOpen(false)
      }
    },
    [translate]
  )

  let logoContent: React.ReactNode = (
    <HeaderLogo
      src={systemLogo}
      loading={loading}
      logoLoaded={logoLoaded}
      className={cn(
        'size-full rounded-lg object-contain',
        systemLogo === DEFAULT_LOGO && 'dark:brightness-0 dark:invert'
      )}
    />
  )
  if (loading) {
    logoContent = <Skeleton className='size-full rounded-lg' />
  } else if (customLogo) {
    logoContent = customLogo
  }

  let desktopAuthContent: React.ReactNode = (
    <Link
      to='/sign-in'
      rel={getPublicAppLinkRel('/sign-in')}
      className={cn(
        buttonVariants(),
        'h-11 rounded-lg px-3.5 text-sm font-medium'
      )}
    >
      {translate('Sign in')}
    </Link>
  )
  if (loading) {
    desktopAuthContent = <Skeleton className='h-11 w-20 rounded-lg' />
  } else if (isAuthenticated) {
    desktopAuthContent = (
      <Suspense fallback={<Skeleton className='size-11 rounded-lg' />}>
        <ProfileDropdown translationLanguage={translationLanguage} />
      </Suspense>
    )
  }

  return (
    <>
      <header
        data-public-header
        lang={toIntlLocale(
          translationLanguage || i18n.resolvedLanguage || i18n.language
        )}
        className='bg-background/80 border-border/40 pointer-events-none fixed inset-x-0 top-0 z-50 h-[var(--app-header-height,3rem)] border-b backdrop-blur-md'
      >
        <div className='pointer-events-auto h-full'>
          <nav className='relative flex h-full items-center gap-1.5 px-2 sm:gap-2 sm:px-3'>
            <div aria-hidden='true' className='size-8 shrink-0' />

            {/* Logo */}
            <a
              href={homeUrl}
              className='group text-foreground hover:bg-accent focus-visible:ring-ring/40 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-sm font-medium transition-colors outline-none select-none focus-visible:ring-2'
            >
              <div className='flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-md'>
                {logoContent}
              </div>
              <span className='max-w-[12rem] truncate'>
                {loading ? <Skeleton className='h-4 w-16' /> : displaySiteName}
              </span>
            </a>

            {/* Desktop nav */}
            <div className='pointer-events-none absolute inset-0 hidden items-center justify-center lg:flex'>
              <div className='pointer-events-auto flex items-center space-x-4 xl:space-x-6'>
                {links.map((link) => {
                  const isActive = pathname === link.href
                  if (link.external) {
                    return (
                      <a
                        key={`${link.href}-${link.title}`}
                        href={link.href}
                        target='_blank'
                        rel={
                          link.nofollow
                            ? 'noopener noreferrer nofollow'
                            : 'noopener noreferrer'
                        }
                        aria-disabled={link.disabled}
                        tabIndex={link.disabled ? -1 : undefined}
                        onClick={(event) => handleNavLinkClick(event, link)}
                        className={cn(
                          'text-muted-foreground hover:text-primary text-sm font-medium transition-colors',
                          link.disabled && 'pointer-events-none opacity-50'
                        )}
                      >
                        {translate(link.title)}
                      </a>
                    )
                  }
                  return (
                    <Link
                      key={`${link.href}-${link.title}`}
                      to={link.href}
                      rel={link.nofollow ? 'nofollow' : undefined}
                      disabled={link.disabled}
                      onClick={(event) => handleNavLinkClick(event, link)}
                      className={cn(
                        'text-sm font-medium transition-colors',
                        isActive
                          ? 'text-foreground'
                          : 'text-muted-foreground hover:text-primary',
                        link.disabled && 'pointer-events-none opacity-50'
                      )}
                    >
                      {translate(link.title)}
                    </Link>
                  )
                })}
              </div>
            </div>

            <div className='ms-auto hidden items-center gap-1 sm:gap-2 lg:flex'>
              {(displayLanguageSwitcher ||
                showThemeSwitch ||
                showNotifications) && (
                <div className='bg-border/40 mx-2 h-4 w-px' />
              )}

              {displayLanguageSwitcher && (
                <DeferredPublicLanguageSwitcher
                  translationLanguage={translationLanguage}
                />
              )}
              {showThemeSwitch && (
                <DeferredPublicThemeSwitch
                  translationLanguage={translationLanguage}
                />
              )}
              {showNotifications && (
                <DeferredPublicNotificationPopover
                  open={notifications.popoverOpen}
                  onOpenChange={notifications.setPopoverOpen}
                  unreadCount={notifications.unreadCount}
                  activeTab={notifications.activeTab}
                  onTabChange={notifications.setActiveTab}
                  notice={notifications.notice}
                  announcements={notifications.announcements}
                  loading={notifications.loading}
                  translationLanguage={translationLanguage}
                />
              )}

              {showAuthButtons && (
                <>
                  <div className='bg-border/40 mx-1 h-4 w-px' />
                  {desktopAuthContent}
                </>
              )}
            </div>

            {/* Mobile: compact actions + hamburger */}
            <div className='ms-auto flex items-center gap-2 lg:hidden'>
              {displayLanguageSwitcher && (
                <DeferredPublicLanguageSwitcher
                  translationLanguage={translationLanguage}
                />
              )}
              {showThemeSwitch && (
                <DeferredPublicThemeSwitch
                  translationLanguage={translationLanguage}
                />
              )}
              {showAuthButtons && !loading && isAuthenticated && (
                <Suspense
                  fallback={<Skeleton className='size-11 rounded-lg' />}
                >
                  <ProfileDropdown translationLanguage={translationLanguage} />
                </Suspense>
              )}
              <button
                ref={mobileMenuToggleRef}
                type='button'
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'icon' }),
                  'size-11'
                )}
                onClick={() => setMobileOpen((v) => !v)}
                aria-label={translate('Toggle navigation menu')}
                aria-expanded={mobileOpen}
                aria-controls={MOBILE_NAVIGATION_ID}
              >
                <div className='relative size-4'>
                  <span
                    className={cn(
                      'absolute inset-x-0 block h-[1.5px] origin-center rounded-full bg-current transition-all duration-300',
                      mobileOpen ? 'top-[7px] rotate-45' : 'top-[3px]'
                    )}
                  />
                  <span
                    className={cn(
                      'absolute inset-x-0 top-[7px] block h-[1.5px] rounded-full bg-current transition-all duration-300',
                      mobileOpen ? 'scale-x-0 opacity-0' : 'opacity-100'
                    )}
                  />
                  <span
                    className={cn(
                      'absolute inset-x-0 block h-[1.5px] origin-center rounded-full bg-current transition-all duration-300',
                      mobileOpen ? 'top-[7px] -rotate-45' : 'top-[11px]'
                    )}
                  />
                </div>
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile full-screen overlay */}
      <div
        ref={mobileMenuRef}
        id={MOBILE_NAVIGATION_ID}
        lang={toIntlLocale(
          translationLanguage || i18n.resolvedLanguage || i18n.language
        )}
        role='dialog'
        aria-modal={mobileOpen ? true : undefined}
        aria-label={translate('Navigation menu')}
        inert={!mobileOpen}
        aria-hidden={!mobileOpen}
        onTransitionEnd={(event) => {
          if (event.target !== event.currentTarget || !mobileOpen) return
          event.currentTarget
            .querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
            ?.focus()
        }}
        className={cn(
          'bg-background/98 fixed inset-0 z-50 backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:pointer-events-none lg:hidden',
          mobileOpen
            ? 'visible pointer-events-auto opacity-100'
            : 'invisible pointer-events-none opacity-0'
        )}
      >
        <button
          type='button'
          onClick={() => closeMobileMenu(true)}
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'icon' }),
            'absolute top-2 right-4 z-10 size-11'
          )}
          aria-label={translate('Close navigation menu')}
        >
          <X aria-hidden='true' className='size-4' />
        </button>
        <div
          ref={mobileMenuScrollRef}
          className='h-full overflow-y-auto overscroll-y-contain'
        >
          <div className='flex min-h-full flex-col justify-between px-8 pt-20 pb-10'>
            <nav className='flex flex-col gap-1'>
              {links.map((link, i) => {
                const isActive = pathname === link.href
                const linkClassName = cn(
                  'flex items-center gap-3 py-3 text-base font-medium tracking-tight transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                  mobileOpen
                    ? 'translate-y-0 opacity-100'
                    : 'translate-y-4 opacity-0',
                  isActive ? 'text-foreground' : 'text-muted-foreground',
                  link.disabled && 'pointer-events-none opacity-50'
                )
                const transitionStyle = {
                  transitionDelay: mobileOpen ? `${100 + i * 50}ms` : '0ms',
                }
                if (link.external) {
                  return (
                    <a
                      key={`${link.href}-${link.title}`}
                      href={link.href}
                      target='_blank'
                      rel={
                        link.nofollow
                          ? 'noopener noreferrer nofollow'
                          : 'noopener noreferrer'
                      }
                      aria-disabled={link.disabled}
                      tabIndex={link.disabled ? -1 : undefined}
                      onClick={(event) => handleNavLinkClick(event, link, true)}
                      className={linkClassName}
                      style={transitionStyle}
                    >
                      {translate(link.title)}
                    </a>
                  )
                }
                return (
                  <Link
                    key={`${link.href}-${link.title}`}
                    to={link.href}
                    rel={link.nofollow ? 'nofollow' : undefined}
                    disabled={link.disabled}
                    onClick={(event) => handleNavLinkClick(event, link, true)}
                    className={linkClassName}
                    style={transitionStyle}
                  >
                    {translate(link.title)}
                  </Link>
                )
              })}
            </nav>

            <div
              className={cn(
                'flex flex-col gap-3 transition-all duration-300',
                mobileOpen
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-4 opacity-0'
              )}
              style={{ transitionDelay: mobileOpen ? '250ms' : '0ms' }}
            >
              {showAuthButtons && (
                <Link
                  to={isAuthenticated ? '/dashboard' : '/sign-in'}
                  rel={getPublicAppLinkRel(
                    isAuthenticated ? '/dashboard' : '/sign-in'
                  )}
                  onClick={() => setMobileOpen(false)}
                  className='bg-foreground text-background inline-flex h-11 items-center justify-center rounded-lg text-sm font-medium transition-opacity hover:opacity-90 active:opacity-80'
                >
                  {isAuthenticated
                    ? translate('Go to Dashboard')
                    : translate('Sign in')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {authPromptTarget ? (
        <Suspense fallback={null}>
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open) {
                closeAuthPrompt()
              }
            }}
            title={translate('Sign in required')}
            description={translate('Please sign in to view {{module}}.', {
              module: authPromptTarget.title,
            })}
            contentClassName='sm:max-w-md'
            contentHeight='auto'
            footer={
              <>
                <Button variant='outline' onClick={closeAuthPrompt}>
                  {translate('Cancel')}
                </Button>
                <Button onClick={navigateToSignIn}>
                  {translate('Sign in now')}
                </Button>
              </>
            }
          >
            <div className='bg-muted/40 text-muted-foreground rounded-lg px-3 py-2 text-sm'>
              {translate('Redirecting to sign in in {{seconds}} seconds.', {
                seconds: authPromptSecondsLeft,
              })}
            </div>
          </Dialog>
        </Suspense>
      ) : null}
    </>
  )
}
