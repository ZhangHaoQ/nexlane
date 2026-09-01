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
import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'

import {
  focusPublicRouteMainContent,
  shouldFocusPublicRouteMainContent,
} from './public-route-focus-core'

export function PublicRouteFocus() {
  const router = useRouter()

  useEffect(() => {
    let frameId: number | null = null
    const unsubscribe = router.subscribe('onRendered', (event) => {
      if (!shouldFocusPublicRouteMainContent(event.pathChanged)) return

      if (frameId !== null) window.cancelAnimationFrame(frameId)
      frameId = window.requestAnimationFrame(() => {
        frameId = null
        focusPublicRouteMainContent()
      })
    })

    return () => {
      unsubscribe()
      if (frameId !== null) window.cancelAnimationFrame(frameId)
    }
  }, [router])

  return null
}
