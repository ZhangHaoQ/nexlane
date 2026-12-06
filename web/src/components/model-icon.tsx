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
import { getLobeIcon } from '@/lib/lobe-icon'
import { getModelProvider } from '@/lib/model-provider'
import { cn } from '@/lib/utils'

/**
 * Vendor logo for a model ID, for pickers and lists. Unrecognised models get
 * a neutral initial tile of the same size so labels stay aligned.
 */
export function ModelIcon(props: {
  model: string
  size?: number
  className?: string
}) {
  const size = props.size ?? 16
  const provider = getModelProvider(props.model)
  if (provider) {
    return (
      <span
        aria-hidden='true'
        className={cn('flex shrink-0 items-center justify-center', props.className)}
        style={{ width: size, height: size }}
      >
        {getLobeIcon(provider.icon, size)}
      </span>
    )
  }
  const initial = props.model.trim().split('/').pop()?.charAt(0) ?? '?'
  return (
    <span
      aria-hidden='true'
      className={cn(
        'bg-muted text-muted-foreground flex shrink-0 items-center justify-center rounded-[4px] font-semibold uppercase',
        props.className
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.6) }}
    >
      {initial}
    </span>
  )
}
