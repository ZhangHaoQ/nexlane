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
import type { QuotaDataItem } from '../types'

export type AnalyticsMetric = 'quota' | 'tokens' | 'requests'

export type AnalyticsTotals = {
  quota: number
  tokens: number
  requests: number
  models: number
}

export type AnalyticsBucket = {
  /** Bucket start, unix seconds. */
  start: number
  quota: number
  tokens: number
  requests: number
  byModel: Map<string, { quota: number; tokens: number; requests: number }>
}

export type ModelRankRow = {
  model: string
  value: number
  /** Share of the metric's total in the range, 0–100. */
  share: number
  /** Change against the previous range in percent; null with no baseline. */
  change: number | null
}

const HOUR = 3600
const DAY = 24 * HOUR

/** Hourly buckets for ranges up to two days, local calendar days beyond. */
export function bucketSecondsFor(rangeSeconds: number): number {
  return rangeSeconds <= 2 * DAY ? HOUR : DAY
}

function bucketStart(seconds: number, bucketSeconds: number): number {
  if (bucketSeconds === HOUR) return seconds - (seconds % HOUR)
  const date = new Date(seconds * 1000)
  date.setHours(0, 0, 0, 0)
  return Math.floor(date.getTime() / 1000)
}

function nextBucket(start: number, bucketSeconds: number): number {
  if (bucketSeconds === HOUR) return start + HOUR
  const date = new Date(start * 1000)
  date.setDate(date.getDate() + 1)
  return Math.floor(date.getTime() / 1000)
}

export function summarizeRows(rows: QuotaDataItem[]): AnalyticsTotals {
  const models = new Set<string>()
  let quota = 0
  let tokens = 0
  let requests = 0
  for (const row of rows) {
    quota += Number(row.quota) || 0
    tokens += Number(row.token_used) || 0
    requests += Number(row.count) || 0
    if (row.model_name) models.add(row.model_name)
  }
  return { quota, tokens, requests, models: models.size }
}

/**
 * Fold the hourly quota rows into consecutive buckets covering the whole
 * range, empty buckets included, so sparklines and bars keep a true time axis.
 */
export function buildBuckets(
  rows: QuotaDataItem[],
  range: { start: number; end: number }
): AnalyticsBucket[] {
  const size = bucketSecondsFor(range.end - range.start)
  const buckets: AnalyticsBucket[] = []
  const index = new Map<number, AnalyticsBucket>()
  for (
    let start = bucketStart(range.start, size);
    start <= range.end;
    start = nextBucket(start, size)
  ) {
    const bucket = {
      start,
      quota: 0,
      tokens: 0,
      requests: 0,
      byModel: new Map(),
    }
    buckets.push(bucket)
    index.set(start, bucket)
  }
  for (const row of rows) {
    const bucket = index.get(bucketStart(row.created_at, size))
    if (!bucket) continue
    const quota = Number(row.quota) || 0
    const tokens = Number(row.token_used) || 0
    const requests = Number(row.count) || 0
    bucket.quota += quota
    bucket.tokens += tokens
    bucket.requests += requests
    const model = row.model_name || '—'
    const entry = bucket.byModel.get(model) ?? {
      quota: 0,
      tokens: 0,
      requests: 0,
    }
    entry.quota += quota
    entry.tokens += tokens
    entry.requests += requests
    bucket.byModel.set(model, entry)
  }
  return buckets
}

function totalsByModel(rows: QuotaDataItem[], metric: AnalyticsMetric) {
  const totals = new Map<string, number>()
  for (const row of rows) {
    const model = row.model_name || '—'
    totals.set(model, (totals.get(model) ?? 0) + metricOf(row, metric))
  }
  return totals
}

function metricOf(row: QuotaDataItem, metric: AnalyticsMetric): number {
  if (metric === 'quota') return Number(row.quota) || 0
  if (metric === 'tokens') return Number(row.token_used) || 0
  return Number(row.count) || 0
}

/** Relative change in percent, or null when there is no prior baseline. */
export function changePercent(
  current: number,
  previous: number
): number | null {
  if (!(previous > 0)) return null
  return ((current - previous) / previous) * 100
}

/** Models ordered by the metric, each with its share and change. */
export function buildModelRanking(
  current: QuotaDataItem[],
  previous: QuotaDataItem[],
  metric: AnalyticsMetric
): ModelRankRow[] {
  const now = totalsByModel(current, metric)
  const before = totalsByModel(previous, metric)
  const total = [...now.values()].reduce((sum, value) => sum + value, 0)
  return [...now.entries()]
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([model, value]) => ({
      model,
      value,
      share: total > 0 ? (value / total) * 100 : 0,
      change: changePercent(value, before.get(model) ?? 0),
    }))
}

/**
 * Series colours, vivid enough to tell apart on light and dark cards. A model
 * keeps its colour across the chart and the ranking because both read it
 * from the same spend-ordered assignment.
 */
export const MODEL_SERIES_COLORS = [
  '#3b5bfd',
  '#d946ef',
  '#f97316',
  '#14b8a6',
  '#eab308',
  '#8b5cf6',
] as const
export const OTHER_SERIES_COLOR = '#9ca3af'

export function assignModelColors(rows: QuotaDataItem[]): Map<string, string> {
  const colors = new Map<string, string>()
  buildModelRanking(rows, [], 'quota')
    .slice(0, MODEL_SERIES_COLORS.length)
    .forEach((row, i) => colors.set(row.model, MODEL_SERIES_COLORS[i]))
  return colors
}
