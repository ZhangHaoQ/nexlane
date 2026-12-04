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
type HomeLoadingStateProps = {
  heading: string
  intro: string
  loadingLabel: string
}

export function HomeLoadingState(props: HomeLoadingStateProps) {
  return (
    <main id='main-content' tabIndex={-1} className='outline-none'>
      <section className='px-6 pt-28 pb-20 md:pt-36 md:pb-24 lg:pt-40'>
        <div className='mx-auto flex max-w-4xl flex-col items-center text-center'>
          <div
            aria-hidden='true'
            className='bg-primary/10 h-4 w-56 max-w-full rounded-full'
          />
          <h1 className='font-display mt-6 text-[clamp(2.75rem,6.5vw,4.75rem)] leading-[1.02] font-bold tracking-tight text-balance'>
            {props.heading}
          </h1>
          <p className='text-muted-foreground mt-6 max-w-2xl text-base leading-relaxed text-pretty md:text-lg'>
            {props.intro}
          </p>

          <div
            role='status'
            aria-live='polite'
            aria-busy='true'
            className='mt-9 w-full'
          >
            <span className='sr-only'>{props.loadingLabel}</span>
            <div
              aria-hidden='true'
              className='flex animate-pulse flex-wrap items-center justify-center gap-3 motion-reduce:animate-none'
            >
              <div className='bg-primary/15 h-12 w-44 rounded-full' />
              <div className='bg-muted h-12 w-36 rounded-full border' />
              <div className='bg-muted h-12 w-28 rounded-full' />
            </div>
          </div>
        </div>

        <div
          aria-hidden='true'
          className='bg-card/60 shadow-primary/5 mx-auto mt-16 max-w-6xl animate-pulse rounded-3xl border p-6 shadow-xl motion-reduce:animate-none md:p-10'
        >
          <div className='grid aspect-[920/420] grid-cols-[1fr_auto_1fr] items-center gap-8'>
            <div className='space-y-4'>
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <div
                  key={row}
                  className='bg-muted ml-auto h-8 w-36 rounded-full'
                />
              ))}
            </div>
            <div className='bg-primary/30 size-20 rounded-[22px]' />
            <div className='space-y-10'>
              {[0, 1, 2].map((row) => (
                <div key={row} className='bg-muted h-8 w-32 rounded-full' />
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
