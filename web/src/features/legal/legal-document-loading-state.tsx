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
import { Skeleton } from '@/components/ui/skeleton'

type LoadingStateProps = {
  loadingLabel: string
}

type LegalDocumentLoadingStateProps = LoadingStateProps & {
  title: string
}

export function LegalDocumentBodyLoadingState({
  loadingLabel,
}: LoadingStateProps) {
  return (
    <div
      role='status'
      aria-live='polite'
      aria-busy='true'
      className='flex flex-col gap-4'
    >
      <span className='sr-only'>{loadingLabel}</span>
      <Skeleton className='h-4 w-full motion-reduce:animate-none' />
      <Skeleton className='h-4 w-[90%] motion-reduce:animate-none' />
      <Skeleton className='h-4 w-[80%] motion-reduce:animate-none' />
    </div>
  )
}

export function LegalDocumentLoadingState({
  title,
  loadingLabel,
}: LegalDocumentLoadingStateProps) {
  return (
    <div className='mx-auto flex max-w-4xl flex-col gap-8 py-12'>
      <h1 className='font-display border-border/60 border-b pb-8 text-[clamp(2.5rem,6vw,4.25rem)] leading-[1.02] font-bold tracking-tight text-balance'>
        {title}
      </h1>
      <LegalDocumentBodyLoadingState loadingLabel={loadingLabel} />
    </div>
  )
}
