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
import { Fragment, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { useSystemConfig } from '@/hooks/use-system-config'
import { DEFAULT_LOGO, DEFAULT_SYSTEM_NAME } from '@/lib/constants'
import {
  getModuleLinkPolicy,
  parseHeaderNavModulesFromStatus,
} from '@/lib/nav-modules'
import { SITE_SOCIAL_PROFILE } from '@/lib/site-identity'
import { cn } from '@/lib/utils'

interface FooterLink {
  text: string
  href: string
  nofollow?: boolean
}

interface FooterColumnProps {
  title: string
  links: FooterLink[]
}

interface FooterProps {
  logo?: string
  name?: string
  columns?: FooterColumnProps[]
  copyright?: string
  translationLanguage?: string
  className?: string
}

function FooterLinkItem(props: {
  link: FooterLink
  translationLanguage?: string
}) {
  const { t } = useTranslation()
  const isExternal = props.link.href.startsWith('http')
  const label = props.translationLanguage
    ? t(props.link.text, { lng: props.translationLanguage })
    : t(props.link.text)

  if (isExternal) {
    return (
      <a
        href={props.link.href}
        target='_blank'
        rel='noopener noreferrer'
        className='text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm transition-colors duration-200'
      >
        {label}
      </a>
    )
  }

  return (
    <Link
      to={props.link.href}
      rel={props.link.nofollow ? 'nofollow' : undefined}
      className='text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm transition-colors duration-200'
    >
      {label}
    </Link>
  )
}

// Renders User Agreement / Privacy Policy links inline with the parent's
// copyright row when either is configured in System Settings → Site. Emits
// fragmented siblings so the parent flex container's gap controls spacing.
function LegalLinks(props: {
  leadingSeparator?: boolean
  translationLanguage?: string
}) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const translate = useCallback(
    (key: string) =>
      props.translationLanguage
        ? t(key, { lng: props.translationLanguage })
        : t(key),
    [props.translationLanguage, t]
  )
  const items: { key: string; label: string; href: string }[] = []
  if (status?.user_agreement_enabled) {
    items.push({
      key: 'user-agreement',
      label: translate('Terms of Service'),
      href: '/user-agreement',
    })
  }
  if (status?.privacy_policy_enabled) {
    items.push({
      key: 'privacy-policy',
      label: translate('Privacy Policy'),
      href: '/privacy-policy',
    })
  }
  if (items.length === 0) {
    return null
  }
  return (
    <>
      {items.map((item, index) => (
        <Fragment key={item.key}>
          {(props.leadingSeparator || index > 0) && (
            <span aria-hidden='true' className='text-muted-foreground/30'>
              ·
            </span>
          )}
          <Link
            to={item.href}
            className='hover:text-foreground inline-flex min-h-11 items-center transition-colors duration-200'
          >
            {item.label}
          </Link>
        </Fragment>
      ))}
    </>
  )
}

// inline=true returns just the inner span for composition in a parent flex
// row. inline=false wraps in a centered/right-aligned div (default).
function ProjectAttribution(props: { currentYear: number; inline?: boolean }) {
  const content = (
    <span className='text-muted-foreground'>
      &copy; {props.currentYear}. Frontend design and development by{' '}
      <a
        href='https://github.com/QuantumNous/new-api'
        target='_blank'
        rel='noopener noreferrer'
        className='text-foreground/70 hover:text-foreground inline-flex min-h-11 items-center font-medium transition-colors'
      >
        New API contributors
      </a>
      .
    </span>
  )
  if (props.inline) {
    return content
  }
  return (
    <div className='text-muted-foreground text-center text-sm sm:text-right'>
      {content}
    </div>
  )
}

export function Footer(props: FooterProps) {
  const { t } = useTranslation()
  const translate = useCallback(
    (key: string) =>
      props.translationLanguage
        ? t(key, { lng: props.translationLanguage })
        : t(key),
    [props.translationLanguage, t]
  )
  const {
    systemName,
    logo: systemLogo,
    footerHtml,
    demoSiteEnabled,
  } = useSystemConfig()
  const { status } = useStatus()

  const displayLogo = systemLogo || props.logo || DEFAULT_LOGO
  const displayName = systemName || props.name || DEFAULT_SYSTEM_NAME
  const isDemoSiteMode = Boolean(demoSiteEnabled)
  const currentYear = new Date().getFullYear()
  const modules = parseHeaderNavModulesFromStatus(
    status as Record<string, unknown> | null
  )
  const pricingLinkPolicy = getModuleLinkPolicy(modules.pricing)
  const rankingsLinkPolicy = getModuleLinkPolicy(modules.rankings)
  const brandLinks: FooterLink[] = []
  if (pricingLinkPolicy.available) {
    brandLinks.push({
      text: 'Models',
      href: '/pricing',
      nofollow: !pricingLinkPolicy.indexable,
    })
  }
  if (rankingsLinkPolicy.available) {
    brandLinks.push({
      text: 'Rankings',
      href: '/rankings',
      nofollow: !rankingsLinkPolicy.indexable,
    })
  }
  brandLinks.push(
    {
      text: 'footer.columns.docs.links.quickStart',
      href: '/docs',
    },
    {
      text: 'OpenAI-Compatible API',
      href: '/openai-compatible-api',
    },
    {
      text: 'LLM Cost Calculator',
      href: '/llm-cost-calculator',
    },
    { text: 'About', href: '/about' },
    { text: 'Roleplay API', href: '/roleplay-ai-api' },
    { text: 'Character Chat API', href: '/character-chat-api' },
    { text: 'AI Companion API', href: '/ai-companion-api' }
  )
  if (displayName === DEFAULT_SYSTEM_NAME) {
    brandLinks.push({
      text: 'Follow LakeLM on X',
      href: SITE_SOCIAL_PROFILE,
    })
  }

  const fallbackColumns = useMemo<FooterColumnProps[]>(
    () => [
      {
        title: translate('footer.columns.about.title'),
        links: [
          {
            text: translate('footer.columns.about.links.aboutProject'),
            href: 'https://docs.newapi.pro/wiki/project-introduction/',
          },
          {
            text: translate('footer.columns.about.links.contact'),
            href: 'https://docs.newapi.pro/support/community-interaction/',
          },
          {
            text: translate('footer.columns.about.links.features'),
            href: 'https://docs.newapi.pro/wiki/features-introduction/',
          },
        ],
      },
      {
        title: translate('footer.columns.docs.title'),
        links: [
          {
            text: translate('footer.columns.docs.links.quickStart'),
            href: 'https://docs.newapi.pro/getting-started/',
          },
          {
            text: translate('footer.columns.docs.links.installation'),
            href: 'https://docs.newapi.pro/installation/',
          },
          {
            text: translate('footer.columns.docs.links.apiDocs'),
            href: 'https://docs.newapi.pro/api/',
          },
        ],
      },
      {
        title: translate('footer.columns.related.title'),
        links: [
          {
            text: translate('footer.columns.related.links.oneApi'),
            href: 'https://github.com/songquanpeng/one-api',
          },
          {
            text: translate('footer.columns.related.links.midjourney'),
            href: 'https://github.com/novicezk/midjourney-proxy',
          },
          {
            text: translate('footer.columns.related.links.newApiKeyTool'),
            href: 'https://github.com/Calcium-Ion/new-api-key-tool',
          },
        ],
      },
    ],
    [translate]
  )

  const displayColumns = props.columns ?? fallbackColumns

  if (footerHtml) {
    return (
      <footer
        className={cn(
          'border-border/40 relative z-10 border-t',
          props.className
        )}
      >
        <div className='mx-auto w-full max-w-6xl px-6 py-5'>
          <div className='bg-muted/20 border-border/50 flex flex-col items-center justify-between gap-4 rounded-2xl border px-4 py-4 backdrop-blur-sm sm:flex-row sm:px-5'>
            <div
              className='custom-footer text-muted-foreground min-w-0 text-center text-sm sm:text-left'
              dangerouslySetInnerHTML={{ __html: footerHtml }}
            />
            <div className='border-border/60 text-muted-foreground flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t pt-4 text-sm sm:w-auto sm:justify-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5'>
              <LegalLinks translationLanguage={props.translationLanguage} />
              <ProjectAttribution currentYear={currentYear} inline />
            </div>
          </div>
        </div>
      </footer>
    )
  }

  return (
    <footer
      className={cn('border-border/40 relative z-10 border-t', props.className)}
    >
      <div className='mx-auto max-w-6xl px-6 py-12 md:py-16'>
        <div className='flex flex-col justify-between gap-10 md:flex-row md:gap-16'>
          {/* Brand column */}
          <div className='w-full max-w-sm shrink-0'>
            <a href='/' className='group flex min-h-11 items-center gap-2.5'>
              <img
                src={displayLogo}
                alt=''
                aria-hidden='true'
                loading='lazy'
                decoding='async'
                width={28}
                height={28}
                className={cn(
                  'size-7 rounded-lg object-contain',
                  displayLogo === DEFAULT_LOGO &&
                    'dark:brightness-0 dark:invert'
                )}
              />
              <span className='text-sm font-semibold tracking-tight'>
                {displayName}
              </span>
            </a>
            <p className='text-muted-foreground mt-3 max-w-[220px] text-sm leading-relaxed'>
              {translate(
                'Reliable AI model access with transparent pricing, usage controls, and one developer workflow.'
              )}
            </p>
            <nav
              aria-label={translate('Product')}
              className='mt-4 grid grid-cols-2 gap-x-6 gap-y-1'
            >
              {brandLinks.map((link) =>
                link.href.startsWith('http') ? (
                  <a
                    key={link.href}
                    href={link.href}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm underline-offset-4 transition-colors hover:underline'
                  >
                    {translate(link.text)}
                  </a>
                ) : (
                  <Link
                    key={link.href}
                    to={link.href}
                    rel={link.nofollow ? 'nofollow' : undefined}
                    className='text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm underline-offset-4 transition-colors hover:underline'
                  >
                    {translate(link.text)}
                  </Link>
                )
              )}
            </nav>
          </div>

          {/* Links columns */}
          {isDemoSiteMode && (
            <div className='grid grid-cols-3 gap-8 md:gap-16'>
              {displayColumns.map((column) => (
                <div key={column.title}>
                  <p className='text-muted-foreground mb-3 text-sm font-semibold'>
                    {translate(column.title)}
                  </p>
                  <ul className='space-y-2.5'>
                    {column.links.map((link) => (
                      <li key={`${link.text}-${link.href}`}>
                        <FooterLinkItem
                          link={link}
                          translationLanguage={props.translationLanguage}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Copyright + optional legal links inline on the left, project
            attribution on the right; wraps on narrow screens. */}
        <div className='border-border/30 mt-12 flex flex-col items-center justify-between gap-x-3 gap-y-2 border-t pt-6 sm:flex-row'>
          <div className='text-muted-foreground flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm sm:justify-start'>
            <span>
              &copy; {currentYear} {displayName}.{' '}
              {props.copyright ?? translate('footer.defaultCopyright')}
            </span>
            <LegalLinks
              leadingSeparator
              translationLanguage={props.translationLanguage}
            />
          </div>
          <ProjectAttribution currentYear={currentYear} />
        </div>
      </div>
    </footer>
  )
}
