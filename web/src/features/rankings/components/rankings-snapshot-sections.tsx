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
import type { ModuleAccess } from '@/lib/nav-modules'

import type { RankingPeriod, RankingsSnapshot } from '../types'
import { MarketShareSection } from './market-share-section'
import { ModelsSection } from './models-section'
import { PulseSection } from './pulse-section'

export function RankingsSnapshotSections(props: {
  snapshot: RankingsSnapshot
  period: RankingPeriod
  pricingAccess: ModuleAccess
}) {
  return (
    <>
      <ModelsSection
        history={props.snapshot.models_history}
        rows={props.snapshot.models}
        period={props.period}
        pricingAccess={props.pricingAccess}
      />

      <MarketShareSection
        history={props.snapshot.vendor_share_history}
        rows={props.snapshot.vendors}
        period={props.period}
        pricingAccess={props.pricingAccess}
      />

      <PulseSection
        movers={props.snapshot.top_movers}
        droppers={props.snapshot.top_droppers}
        pricingAccess={props.pricingAccess}
      />
    </>
  )
}
