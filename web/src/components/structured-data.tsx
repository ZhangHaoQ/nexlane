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
import { useEffect } from 'react'

import { syncStructuredDataElement } from '@/lib/structured-data-lifecycle'

interface StructuredDataProps {
  id?: string
  data: Record<string, unknown> | null
  preserveExisting?: boolean
}

export function StructuredData(props: StructuredDataProps) {
  const serialized =
    props.data === null
      ? null
      : JSON.stringify(props.data).replaceAll('<', '\\u003c')

  useEffect(() => {
    if (!props.id) return

    const element = syncStructuredDataElement(
      document,
      props.id,
      serialized,
      props.preserveExisting === true
    )

    return () => {
      element?.remove()
    }
  }, [props.id, props.preserveExisting, serialized])

  if (props.id || serialized === null) return null

  return <script type='application/ld+json'>{serialized}</script>
}
