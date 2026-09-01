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
import { useEffect, useState, type ComponentType } from 'react'

import { LOBE_ICON_LOADERS } from '@/lib/lobe-icon-loaders.generated'

type IconComponent = ComponentType<Record<string, unknown>>
type IconNamespace = IconComponent & Record<string, unknown>

const lobeIconLoads = new Map<string, Promise<IconNamespace | null>>()

function isIconComponent(value: unknown): value is IconComponent {
  return typeof value === 'function' || typeof value === 'object'
}

function loadLobeIcon(baseKey: string): Promise<IconNamespace | null> {
  const existingLoad = lobeIconLoads.get(baseKey)
  if (existingLoad) return existingLoad

  const loader = LOBE_ICON_LOADERS[baseKey as keyof typeof LOBE_ICON_LOADERS]
  if (!loader) return Promise.resolve(null)

  const load = loader()
    .then((module) => {
      const icon = module.default as unknown as IconNamespace | undefined
      return isIconComponent(icon) ? icon : null
    })
    .catch(() => null)

  lobeIconLoads.set(baseKey, load)
  return load
}

function parseValue(raw: string | undefined | null): string | number | boolean {
  if (raw == null) return true

  let value = String(raw).trim()
  if (value.startsWith('{') && value.endsWith('}')) {
    value = value.slice(1, -1).trim()
  }
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1)
  }
  if (value === 'true') return true
  if (value === 'false') return false
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value)
  return value
}

export function IconFallback(props: { iconName: string; size: number }) {
  return (
    <div
      className='bg-muted text-muted-foreground flex items-center justify-center rounded-full text-xs font-medium'
      style={{ width: props.size, height: props.size }}
    >
      {props.iconName.charAt(0).toUpperCase() || '?'}
    </div>
  )
}

export function AsyncLobeIcon(props: {
  baseKey: string
  iconName: string
  segments: string[]
  size: number
}) {
  const [BaseIcon, setBaseIcon] = useState<IconNamespace | null | undefined>()

  useEffect(() => {
    let active = true

    void loadLobeIcon(props.baseKey).then((icon) => {
      if (active) setBaseIcon(() => icon)
    })

    return () => {
      active = false
    }
  }, [props.baseKey])

  if (!BaseIcon) {
    return <IconFallback iconName={props.iconName} size={props.size} />
  }

  let Icon = BaseIcon as IconComponent
  let propStartIndex: number

  if (
    props.segments.length > 1 &&
    isIconComponent(BaseIcon[props.segments[1]])
  ) {
    Icon = BaseIcon[props.segments[1]] as IconComponent
    propStartIndex = 2
  } else {
    propStartIndex =
      props.segments.length > 1 && /^[A-Z]/.test(props.segments[1]) ? 2 : 1
  }

  const iconProps: Record<string, string | number | boolean> = {}

  for (let i = propStartIndex; i < props.segments.length; i++) {
    const segment = props.segments[i]
    if (!segment) continue

    const equalsIndex = segment.indexOf('=')
    if (equalsIndex === -1) {
      iconProps[segment.trim()] = true
      continue
    }

    const key = segment.slice(0, equalsIndex).trim()
    const rawValue = segment.slice(equalsIndex + 1).trim()
    iconProps[key] = parseValue(rawValue)
  }

  if (iconProps.size == null) iconProps.size = props.size

  return <Icon {...iconProps} />
}
