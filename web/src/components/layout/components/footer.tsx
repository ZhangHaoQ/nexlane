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
import { Fragment, lazy, Suspense, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { LogoTile } from '@/assets/logo'
import { LaneField } from '@/components/brand'
import { useStatus } from '@/hooks/use-status'
import { useSystemConfig } from '@/hooks/use-system-config'
import { DEFAULT_LOGO, DEFAULT_SYSTEM_NAME } from '@/lib/constants'
import {
  getModuleLinkPolicy,
  parseHeaderNavModulesFromStatus,
} from '@/lib/nav-modules'
import { PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION } from '@/lib/seo-routes'
import { SITE_SOCIAL_PROFILE } from '@/lib/site-identity'
import { SUPPORT_HREF } from '@/lib/support'
import { cn } from '@/lib/utils'

const HtmlContent = lazy(() =>
  import('@/components/html-content').then((module) => ({
    default: module.HtmlContent,
  }))
)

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

const FOOTER_LINK_CLASS =
  'text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm transition-colors duration-200'

function FooterLinkItem(props: {
  link: FooterLink
  translationLanguage?: string
}) {
  const { t } = useTranslation()
  const label = props.translationLanguage
    ? t(props.link.text, { lng: props.translationLanguage })
    : t(props.link.text)

  if (props.link.href.startsWith('mailto:')) {
    return (
      <a href={props.link.href} className={FOOTER_LINK_CLASS}>
        {label}
      </a>
    )
  }

  if (props.link.href.startsWith('http')) {
    return (
      <a
        href={props.link.href}
        target='_blank'
        rel='noopener noreferrer'
        className={FOOTER_LINK_CLASS}
      >
        {label}
      </a>
    )
  }

  return (
    <Link
      to={props.link.href}
      rel={props.link.nofollow ? 'nofollow' : undefined}
      className={FOOTER_LINK_CLASS}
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

export function Footer(props: FooterProps) {
  const { t } = useTranslation()
  const translate = useCallback(
    (key: string) =>
      props.translationLanguage
        ? t(key, { lng: props.translationLanguage })
        : t(key),
    [props.translationLanguage, t]
  )
  const { systemName, logo: systemLogo, footerHtml } = useSystemConfig()
  const { status } = useStatus()

  const displayLogo = systemLogo || props.logo || DEFAULT_LOGO
  const displayName = systemName || props.name || DEFAULT_SYSTEM_NAME
  const currentYear = new Date().getFullYear()
  const modules = parseHeaderNavModulesFromStatus(
    status as Record<string, unknown> | null
  )
  const pricingLinkPolicy = getModuleLinkPolicy(modules.pricing)
  const rankingsLinkPolicy = getModuleLinkPolicy(modules.rankings)

  const productLinks: FooterLink[] = []
  if (pricingLinkPolicy.available) {
    productLinks.push({
      text: 'Models',
      href: '/pricing',
      nofollow: !pricingLinkPolicy.indexable,
    })
  }
  if (PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION && rankingsLinkPolicy.available) {
    productLinks.push({
      text: 'Rankings',
      href: '/rankings',
      nofollow: !rankingsLinkPolicy.indexable,
    })
  }
  productLinks.push(
    { text: 'LLM cost calculator', href: '/llm-cost-calculator' },
    { text: 'About', href: '/about' }
  )

  const resourceLinks: FooterLink[] = [
    { text: 'footer.columns.docs.links.quickStart', href: '/docs' },
    { text: 'OpenAI-Compatible API', href: '/openai-compatible-api' },
    { text: 'footer.columns.docs.links.apiDocs', href: '/docs#first-request' },
    { text: 'Contact support', href: SUPPORT_HREF },
  ]
  if (displayName === DEFAULT_SYSTEM_NAME) {
    resourceLinks.push({
      text: 'Follow Nexlane on X',
      href: SITE_SOCIAL_PROFILE,
    })
  }

  const columns: FooterColumnProps[] = props.columns ?? [
    { title: 'Product', links: productLinks },
    { title: 'Resources', links: resourceLinks },
  ]

  return (
    <footer
      className={cn(
        'border-border/60 relative z-10 overflow-hidden border-t',
        props.className
      )}
    >
      <LaneField direction='left' className='opacity-25' />
      <div className='relative mx-auto max-w-(--workspace-max-width) px-4 py-14 sm:px-6 md:py-20'>
        <div className='grid gap-12 lg:grid-cols-[1.1fr_2fr] lg:gap-16'>
          {/* Brand column */}
          <div className='max-w-sm'>
            <a href='/' className='group flex min-h-11 items-center gap-2.5'>
              {displayLogo === DEFAULT_LOGO ? (
                <LogoTile aria-hidden='true' className='size-8 shrink-0' />
              ) : (
                <img
                  src={displayLogo}
                  alt=''
                  aria-hidden='true'
                  loading='lazy'
                  decoding='async'
                  width={32}
                  height={32}
                  className='size-8 shrink-0 rounded-lg object-contain'
                />
              )}
              <span className='text-foreground text-[17px] font-bold tracking-[-0.02em]'>
                {displayName}
              </span>
            </a>
            <p className='font-display text-foreground/80 mt-5 max-w-[20rem] text-xl leading-snug font-bold tracking-tight text-balance'>
              {translate(
                'Reliable AI model access with transparent pricing, usage controls, and one developer workflow.'
              )}
            </p>
          </div>

          {/* Link columns */}
          <div className='grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 sm:gap-x-10'>
            {columns.map((column) => (
              <nav key={column.title} aria-label={translate(column.title)}>
                <p className='text-primary text-xs font-semibold tracking-[0.14em] uppercase'>
                  {translate(column.title)}
                </p>
                <ul className='mt-3 space-y-0.5'>
                  {column.links.map((link) => (
                    <li key={`${link.text}-${link.href}`}>
                      <FooterLinkItem
                        link={link}
                        translationLanguage={props.translationLanguage}
                      />
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {footerHtml && (
          <Suspense fallback={null}>
            <HtmlContent
              content={footerHtml}
              variant='isolated'
              className='custom-footer text-muted-foreground mt-10 text-sm'
            />
          </Suspense>
        )}

        {/* Copyright + optional legal links inline on the left, project
            attribution on the right; wraps on narrow screens. */}
        <div className='border-border/60 mt-14 flex flex-col items-center justify-between gap-x-3 gap-y-2 border-t pt-6 sm:flex-row'>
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
          <p className='text-center sm:text-right'>
            <span className='text-muted-foreground text-xs'>
              Frontend design and development by{' '}
              <a
                href='https://github.com/QuantumNous/new-api'
                target='_blank'
                rel='noopener noreferrer'
                className='hover:text-foreground inline-flex min-h-11 items-center underline-offset-4 transition-colors hover:underline'
              >
                New API contributors
              </a>
              .
            </span>
          </p>
        </div>
      </div>
    </footer>
  )
}
