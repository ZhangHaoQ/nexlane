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
export type StackedHistoryPoint = {
  bucket: string
  label: string
  series: string
  value: number
}

export type StackedHistorySegment = {
  series: string
  value: number
  heightPercent: number
}

export type StackedHistoryBucket = {
  key: string
  label: string
  total: number
  segments: StackedHistorySegment[]
}

export type StackedHistoryData = {
  buckets: StackedHistoryBucket[]
  maximum: number
  ticks: number[]
}

const AXIS_INTERVALS = 4

export function buildStackedHistoryData(
  points: StackedHistoryPoint[],
  seriesOrder: string[],
  fixedMaximum?: number
): StackedHistoryData {
  const bucketMap = new Map<
    string,
    { label: string; values: Map<string, number> }
  >()

  for (const point of points) {
    if (!Number.isFinite(point.value) || point.value < 0) continue
    const bucket = bucketMap.get(point.bucket) ?? {
      label: point.label,
      values: new Map<string, number>(),
    }
    bucket.values.set(
      point.series,
      (bucket.values.get(point.series) ?? 0) + point.value
    )
    bucketMap.set(point.bucket, bucket)
  }

  const knownSeries = new Set(seriesOrder)
  const discoveredSeries = points
    .map((point) => point.series)
    .filter((series, index, all) => {
      return !knownSeries.has(series) && all.indexOf(series) === index
    })
  const orderedSeries = [...seriesOrder, ...discoveredSeries]

  const rawBuckets = [...bucketMap.entries()].map(([key, bucket]) => {
    const segments = orderedSeries
      .map((series) => ({
        series,
        value: bucket.values.get(series) ?? 0,
      }))
      .filter((segment) => segment.value > 0)
    return {
      key,
      label: bucket.label,
      total: segments.reduce((sum, segment) => sum + segment.value, 0),
      segments,
    }
  })

  const largestBucket = Math.max(0, ...rawBuckets.map((bucket) => bucket.total))
  const maximum =
    fixedMaximum && fixedMaximum > 0
      ? fixedMaximum
      : getNiceAxisMaximum(largestBucket)

  return {
    buckets: rawBuckets.map((bucket) => ({
      ...bucket,
      segments: bucket.segments.map((segment) => ({
        ...segment,
        heightPercent: Math.min(100, (segment.value / maximum) * 100),
      })),
    })),
    maximum,
    ticks: Array.from(
      { length: AXIS_INTERVALS + 1 },
      (_, index) => (maximum * index) / AXIS_INTERVALS
    ),
  }
}

function getNiceAxisMaximum(value: number): number {
  if (value <= 0) return 1

  const roughStep = value / AXIS_INTERVALS
  const magnitude = 10 ** Math.floor(Math.log10(roughStep))
  const normalized = roughStep / magnitude
  let factor = 10
  if (normalized <= 1) {
    factor = 1
  } else if (normalized <= 2) {
    factor = 2
  } else if (normalized <= 2.5) {
    factor = 2.5
  } else if (normalized <= 3) {
    factor = 3
  } else if (normalized <= 5) {
    factor = 5
  }
  const step = factor * magnitude
  return Math.ceil(value / step) * step
}
