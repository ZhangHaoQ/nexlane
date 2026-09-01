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
const errorActionBaseClassName =
  'inline-flex h-11 items-center justify-center rounded-md border px-4 text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,opacity,transform] duration-100 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/40 active:scale-[0.98]'

const errorActionVariantClassNames = {
  primary: 'border-transparent bg-foreground text-background hover:opacity-90',
  outline:
    'border-border bg-transparent text-foreground hover:border-border/80 hover:bg-muted dark:hover:bg-muted/60',
} as const

export function getErrorActionClassName(
  variant: keyof typeof errorActionVariantClassNames
): string {
  return `${errorActionBaseClassName} ${errorActionVariantClassNames[variant]}`
}
