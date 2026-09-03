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
export type LegalDocumentPath = '/privacy-policy' | '/user-agreement'

export const PROMOTE_RANKINGS_IN_PUBLIC_NAVIGATION = false

const ENGLISH_MARKETING_PATHS = new Set([
  '/',
  '/about',
  '/docs',
  '/pricing',
  '/rankings',
  '/roleplay-ai-api',
  '/character-chat-api',
  '/ai-companion-api',
  '/openai-compatible-api',
  '/llm-cost-calculator',
])

const LEGAL_DOCUMENT_PATHS = new Set<LegalDocumentPath>([
  '/privacy-policy',
  '/user-agreement',
])

export function normalizeSeoPathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/'
  return pathname.replace(/\/+$/, '') || '/'
}

export function isEnglishMarketingPath(pathname: string): boolean {
  const normalizedPath = normalizeSeoPathname(pathname)
  return (
    ENGLISH_MARKETING_PATHS.has(normalizedPath) ||
    normalizedPath.startsWith('/pricing/')
  )
}

export function isLegalDocumentPath(pathname: string): boolean {
  return LEGAL_DOCUMENT_PATHS.has(
    normalizeSeoPathname(pathname) as LegalDocumentPath
  )
}

export function isModelDetailSeoPath(pathname: string): boolean {
  const normalizedPath = normalizeSeoPathname(pathname)
  return (
    normalizedPath.startsWith('/pricing/') &&
    normalizedPath.length > '/pricing/'.length
  )
}
