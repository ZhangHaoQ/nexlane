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
type AboutLoadingStateProps = {
  heading: string
  intro: string
  loadingLabel: string
}

export function AboutLoadingState({
  heading,
  intro,
  loadingLabel,
}: AboutLoadingStateProps) {
  return (
    <div className='mx-auto max-w-6xl py-12 sm:py-16'>
      <header className='max-w-3xl'>
        <h1 className='text-3xl leading-tight font-bold tracking-tight sm:text-5xl'>
          {heading}
        </h1>
        <p className='text-muted-foreground mt-6 max-w-2xl text-base leading-8 sm:text-lg'>
          {intro}
        </p>
      </header>

      <div
        role='status'
        aria-live='polite'
        aria-busy='true'
        className='mt-12 flex max-w-4xl flex-col gap-4'
      >
        <span className='sr-only'>{loadingLabel}</span>
        <div
          aria-hidden='true'
          className='bg-primary/10 h-6 w-[38%] animate-pulse rounded-md motion-reduce:animate-none'
        />
        <div
          aria-hidden='true'
          className='bg-primary/10 h-4 w-full animate-pulse rounded-md motion-reduce:animate-none'
        />
        <div
          aria-hidden='true'
          className='bg-primary/10 h-4 w-[90%] animate-pulse rounded-md motion-reduce:animate-none'
        />
        <div
          aria-hidden='true'
          className='bg-primary/10 h-4 w-[80%] animate-pulse rounded-md motion-reduce:animate-none'
        />
      </div>
    </div>
  )
}
