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
import type { ReactNode } from 'react'

import { Skeleton } from '@/components/ui/skeleton'

const MODEL_DETAILS_SKELETON_KEYS = ['first', 'second', 'third', 'fourth']
const REDUCED_MOTION_CLASS = 'motion-reduce:animate-none'

type ModelDetailsLoadingStateProps = {
  modelName: string
  detailsLabel: string
  loadingLabel: string
  breadcrumb: ReactNode
}

export function ModelDetailsLoadingState(props: ModelDetailsLoadingStateProps) {
  return (
    <main
      id='main-content'
      tabIndex={-1}
      className='mx-auto w-full max-w-5xl px-4 pt-20 pb-8 outline-none sm:px-6'
    >
      {props.breadcrumb}
      <header className='max-w-3xl pb-2'>
        <h1 className='font-mono text-xl leading-tight font-bold tracking-tight break-all sm:text-2xl'>
          {props.modelName}
        </h1>
        <p className='text-muted-foreground mt-1 text-sm'>
          {props.detailsLabel}
        </p>
      </header>

      <div role='status' aria-live='polite' aria-busy='true'>
        <span className='sr-only'>{props.loadingLabel}</span>
        <div aria-hidden='true' className='mt-3 space-y-2'>
          <Skeleton className={`h-4 w-40 ${REDUCED_MOTION_CLASS}`} />
          <Skeleton className={`h-4 w-full max-w-md ${REDUCED_MOTION_CLASS}`} />
        </div>
        <div
          aria-hidden='true'
          className='mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4'
        >
          {MODEL_DETAILS_SKELETON_KEYS.map((key) => (
            <Skeleton
              key={`metric-${key}`}
              className={`h-16 w-full ${REDUCED_MOTION_CLASS}`}
            />
          ))}
        </div>
        <div aria-hidden='true' className='mt-6 space-y-3'>
          {MODEL_DETAILS_SKELETON_KEYS.map((key) => (
            <Skeleton
              key={`section-${key}`}
              className={`h-24 w-full ${REDUCED_MOTION_CLASS}`}
            />
          ))}
        </div>
      </div>
    </main>
  )
}
