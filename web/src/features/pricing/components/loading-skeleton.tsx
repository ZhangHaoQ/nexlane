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

const SIDEBAR_SKELETON_SECTIONS = ['quota', 'endpoint', 'provider', 'group']
const CARD_SKELETONS = Array.from(
  { length: 9 },
  (_, index) => `model-card-${index + 1}`
)
const FILTER_SKELETONS = [
  { key: 'quota', width: 80 },
  { key: 'endpoint', width: 90 },
  { key: 'provider', width: 75 },
  { key: 'group', width: 85 },
  { key: 'tag', width: 70 },
]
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
      className='grid gap-4 xl:col-span-2 xl:grid-cols-[330px_minmax(0,1fr)]'
    >
      <span className='sr-only'>{t('Loading...')}</span>
      <SidebarSkeleton />
      <div className='min-w-0 space-y-5'>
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
    <div className='hidden space-y-6 rounded-xl border p-5 xl:block'>
      {SIDEBAR_SKELETON_SECTIONS.map((section) => (
        <div key={section} className='space-y-3'>
          <Skeleton className='h-4 w-24' />
          <div className='space-y-2'>
            <Skeleton className='h-8 w-full rounded-lg' />
            <Skeleton className='h-8 w-[86%] rounded-lg' />
          </div>
        </div>
      ))}
    </div>
  )
}

function CardContentSkeleton() {
  return (
    <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
      {CARD_SKELETONS.map((card) => (
        <div key={card} className='rounded-xl border p-5'>
          <div className='flex items-start justify-between gap-3'>
            <div className='flex min-w-0 items-start gap-3'>
              <Skeleton className='size-10 shrink-0 rounded-xl' />
              <div className='min-w-0 flex-1 space-y-2'>
                <Skeleton className='h-5 w-36' />
                <Skeleton className='h-3.5 w-48' />
              </div>
            </div>
            <Skeleton className='h-8 w-16 rounded-md' />
          </div>
          <div className='mt-4 space-y-2'>
            <Skeleton className='h-3.5 w-full' />
            <Skeleton className='h-3.5 w-4/5' />
          </div>
          <div className='mt-4 flex items-center gap-2'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-4 w-16' />
          </div>
          <div className='mt-2 flex items-center gap-3'>
            <Skeleton className='h-3.5 w-14' />
            <Skeleton className='h-3.5 w-14' />
            <Skeleton className='h-3.5 w-8' />
          </div>
        </div>
      ))}
    </div>
  )
}

function FilterBarSkeleton() {
  return (
    <div className='space-y-3'>
      <div className='flex items-center gap-3'>
        <div className='flex flex-1 flex-wrap items-center gap-2'>
          {FILTER_SKELETONS.map((filter) => (
            <Skeleton
              key={filter.key}
              className='h-8 rounded-lg'
              style={{ width: `${filter.width}px` }}
            />
          ))}
        </div>
        <div className='flex items-center gap-2'>
          <Skeleton className='h-8 w-24 rounded-lg' />
          <Skeleton className='h-8 w-20 rounded-lg' />
          <Skeleton className='h-8 w-24' />
          <Skeleton className='h-8 w-20 rounded-lg' />
        </div>
      </div>
      <Skeleton className='h-5 w-24' />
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
