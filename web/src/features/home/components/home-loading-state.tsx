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
      <section className='px-6 pt-28 pb-20 md:pt-32 md:pb-24 lg:pt-36 lg:pb-28'>
        <div className='mx-auto grid min-h-[36rem] max-w-6xl grid-cols-1 items-start gap-16 lg:grid-cols-12 lg:gap-8'>
          <div className='flex flex-col items-start text-left lg:col-span-6'>
            <div
              aria-hidden='true'
              className='bg-primary/10 mb-5 h-8 w-64 max-w-full rounded-full'
            />
            <h1 className='max-w-xl text-[clamp(2rem,4vw,3rem)] leading-[1.15] font-bold tracking-tight text-balance'>
              {props.heading}
            </h1>
            <p className='text-muted-foreground mt-5 max-w-md text-sm leading-7 text-pretty'>
              {props.intro}
            </p>

            <div
              role='status'
              aria-live='polite'
              aria-busy='true'
              className='mt-8 w-full max-w-md'
            >
              <span className='sr-only'>{props.loadingLabel}</span>
              <div
                aria-hidden='true'
                className='flex animate-pulse flex-wrap gap-2 motion-reduce:animate-none'
              >
                <div className='bg-primary/15 h-11 w-36 rounded-md' />
                <div className='bg-muted h-11 w-28 rounded-md border' />
                <div className='bg-muted h-11 w-24 rounded-md' />
              </div>
            </div>
          </div>

          <div
            aria-hidden='true'
            className='border-border/60 bg-card min-h-[30rem] w-full animate-pulse overflow-hidden rounded-2xl border p-5 shadow-sm motion-reduce:animate-none lg:col-span-6'
          >
            <div className='border-border/50 flex gap-2 border-b pb-4'>
              <div className='bg-primary/15 h-7 w-16 rounded-md' />
              <div className='bg-muted h-7 w-24 rounded-md' />
              <div className='bg-muted h-7 w-20 rounded-md' />
            </div>
            <div className='space-y-4 pt-7'>
              <div className='bg-primary/10 h-4 w-36 rounded' />
              <div className='bg-muted h-4 w-[86%] rounded' />
              <div className='bg-muted h-4 w-[72%] rounded' />
              <div className='bg-muted h-4 w-[90%] rounded' />
              <div className='bg-muted h-4 w-[64%] rounded' />
            </div>
            <div className='border-border/50 mt-10 space-y-4 border-t pt-7'>
              <div className='bg-primary/10 h-4 w-28 rounded' />
              <div className='bg-muted h-4 w-[78%] rounded' />
              <div className='bg-muted h-4 w-[58%] rounded' />
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
