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
import type { CSSProperties } from 'react'

export type UserAvatarStyle = Pick<
  CSSProperties,
  'backgroundColor' | 'backgroundImage' | 'boxShadow' | 'color' | 'textShadow'
>

// Hand-tuned two-stop gradients that sit well next to the indigo brand in both
// themes; a hashed hue wheel produced muddy browns and olives.
const AVATAR_GRADIENTS: ReadonlyArray<readonly [string, string]> = [
  ['#818cf8', '#6366f1'],
  ['#a78bfa', '#7c3aed'],
  ['#f472b6', '#db2777'],
  ['#fb7185', '#e11d48'],
  ['#fdba74', '#f97316'],
  ['#fcd34d', '#f59e0b'],
  ['#6ee7b7', '#10b981'],
  ['#5eead4', '#0d9488'],
  ['#7dd3fc', '#0ea5e9'],
  ['#93c5fd', '#3b82f6'],
]

function hashString(value: string): number {
  let hash = 0
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0
  }
  return hash
}

export function getUserAvatarStyle(name: string): UserAvatarStyle {
  const [from, to] =
    AVATAR_GRADIENTS[hashString(name) % AVATAR_GRADIENTS.length]

  return {
    backgroundColor: to,
    backgroundImage: `linear-gradient(140deg, ${from} 0%, ${to} 100%)`,
    boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / 0.18)',
    color: 'white',
    textShadow: '0 1px 1px rgb(0 0 0 / 0.12)',
  }
}

export function getUserAvatarFallback(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?'
}
