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
export function ModelDetailsTerminalState(props: {
  actions: React.ReactNode
  announce?: boolean
  breadcrumb: React.ReactNode
  description: string
  title: string
}) {
  return (
    <main
      id='main-content'
      tabIndex={-1}
      className='mx-auto w-full max-w-5xl px-4 pt-20 pb-10 outline-none sm:px-6'
    >
      {props.breadcrumb}
      <div className='mx-auto flex min-h-[52svh] max-w-2xl flex-col items-center justify-center text-center'>
        <div
          role={props.announce ? 'alert' : undefined}
          aria-atomic={props.announce ? 'true' : undefined}
        >
          <h1 className='text-xl font-semibold tracking-tight text-balance sm:text-2xl'>
            {props.title}
          </h1>
          <p className='text-muted-foreground mt-3 max-w-lg text-sm leading-6 text-pretty'>
            {props.description}
          </p>
        </div>
        <div className='mt-5 flex w-full max-w-sm flex-col gap-2 sm:w-auto sm:max-w-none sm:flex-row sm:justify-center'>
          {props.actions}
        </div>
      </div>
    </main>
  )
}
