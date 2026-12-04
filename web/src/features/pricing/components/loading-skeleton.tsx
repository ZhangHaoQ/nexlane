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
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'

import { VIEW_MODES, type ViewMode } from '../constants'

const SIDEBAR_SKELETON_SECTIONS = ['provider', 'endpoint', 'billing', 'group']
const SIDEBAR_SKELETON_ROWS = ['row-1', 'row-2', 'row-3']
const CARD_SKELETONS = Array.from(
  { length: 6 },
  (_, index) => `model-card-${index + 1}`
)
const TAB_SKELETONS = [
  { key: 'all', width: 56 },
  { key: 'chat', width: 104 },
  { key: 'responses', width: 120 },
]
const SPEC_SKELETONS = ['input', 'output', 'cache', 'endpoints']
const TABLE_COLUMNS = [
  { key: 'model', width: 200 },
  { key: 'input', width: 100 },
  { key: 'output', width: 100 },
  { key: 'cache', width: 100 },
  { key: 'quota', width: 80 },
  { key: 'action', width: 100 },
]
const TABLE_ROWS = Array.from(
  { length: 10 },
  (_, index) => `model-row-${index + 1}`
)
const PAGINATION_SKELETONS = ['previous', 'page-1', 'page-2', 'next']

export interface CatalogLoadingSkeletonProps {
  viewMode?: ViewMode
}

export function CatalogLoadingSkeleton(props: CatalogLoadingSkeletonProps) {
  const { t } = useTranslation()
  const viewMode = props.viewMode ?? VIEW_MODES.CARD

  return (
    <div
      role='status'
      aria-live='polite'
      aria-busy='true'
      className='grid gap-6 xl:col-span-2 xl:grid-cols-[256px_minmax(0,1fr)]'
    >
      <span className='sr-only'>{t('Loading...')}</span>
      <SidebarSkeleton />
      <div className='min-w-0 space-y-4'>
        <FilterBarSkeleton />
        {viewMode === VIEW_MODES.TABLE ? (
          <TableContentSkeleton />
        ) : (
          <CardContentSkeleton />
        )}
      </div>
    </div>
  )
}

function SidebarSkeleton() {
  return (
    <div className='hidden space-y-6 xl:block'>
      <Skeleton className='h-3.5 w-16' />
      {SIDEBAR_SKELETON_SECTIONS.map((section) => (
        <div key={section} className='space-y-2.5'>
          <Skeleton className='h-4 w-24' />
          {SIDEBAR_SKELETON_ROWS.map((row) => (
            <div key={row} className='flex items-center gap-2.5'>
              <Skeleton className='size-4 rounded-[5px]' />
              <Skeleton className='h-3.5 flex-1' />
              <Skeleton className='h-3.5 w-5' />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function CardContentSkeleton() {
  return (
    <div className='grid grid-cols-1 gap-3 xl:grid-cols-2'>
      {CARD_SKELETONS.map((card) => (
        <div key={card} className='rounded-xl border p-4 sm:p-5'>
          <div className='flex items-start gap-3'>
            <Skeleton className='size-10 shrink-0 rounded-lg' />
            <div className='min-w-0 flex-1 space-y-2'>
              <Skeleton className='h-4 w-44' />
              <Skeleton className='h-3 w-28' />
            </div>
            <Skeleton className='h-8 w-28 rounded-md' />
          </div>
          <div className='mt-4 space-y-2'>
            <Skeleton className='h-3.5 w-full' />
            <Skeleton className='h-3.5 w-3/5' />
          </div>
          <div className='mt-4 flex gap-6 border-t pt-3'>
            {SPEC_SKELETONS.map((spec) => (
              <div key={spec} className='space-y-1.5'>
                <Skeleton className='h-3 w-14' />
                <Skeleton className='h-4 w-16' />
              </div>
            ))}
          </div>
          <div className='mt-3 flex items-center gap-1.5'>
            <Skeleton className='h-5 w-20' />
            <Skeleton className='h-5 w-12' />
            <Skeleton className='h-5 w-12' />
          </div>
        </div>
      ))}
    </div>
  )
}

function FilterBarSkeleton() {
  return (
    <div className='space-y-3'>
      <div className='flex gap-5 border-b pb-2.5'>
        {TAB_SKELETONS.map((tab) => (
          <Skeleton
            key={tab.key}
            className='h-5'
            style={{ width: `${tab.width}px` }}
          />
        ))}
      </div>
      <div className='flex items-center justify-between gap-3'>
        <Skeleton className='h-5 w-24' />
        <div className='flex items-center gap-2'>
          <Skeleton className='hidden h-8 w-36 rounded-lg md:block' />
          <Skeleton className='hidden h-8 w-24 rounded-lg md:block' />
          <Skeleton className='h-8 w-28 rounded-lg' />
          <Skeleton className='h-8 w-16 rounded-lg' />
        </div>
      </div>
    </div>
  )
}

function TableContentSkeleton() {
  return (
    <div className='space-y-4'>
      <div className='overflow-hidden rounded-lg border'>
        <div className='bg-muted/30 border-b px-4 py-3'>
          <div className='flex items-center gap-4'>
            {TABLE_COLUMNS.map((column) => (
              <Skeleton
                key={column.key}
                className='h-4'
                style={{ width: `${column.width}px` }}
              />
            ))}
          </div>
        </div>
        {TABLE_ROWS.map((row) => (
          <div
            key={row}
            className='flex items-center gap-4 border-b px-4 py-3 last:border-b-0'
          >
            {TABLE_COLUMNS.map((column) => (
              <Skeleton
                key={`${row}-${column.key}`}
                className='h-5'
                style={{ width: `${column.width}px` }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className='flex items-center justify-between'>
        <Skeleton className='h-5 w-32' />
        <div className='flex items-center gap-2'>
          {PAGINATION_SKELETONS.map((control) => (
            <Skeleton key={control} className='size-8' />
          ))}
        </div>
      </div>
    </div>
  )
}
