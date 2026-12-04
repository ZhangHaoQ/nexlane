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

export type UsageTotals = { quota: number; tokens: number; requests: number }
export type DayTotals = UsageTotals & { dayStart: number }
export type ModelTotals = UsageTotals & { model: string }
export type ActivityMetric = keyof UsageTotals

/** One stacked bar: spend per charted model on a single day. */
export type ModelDay = { dayStart: number; byModel: Record<string, number> }

export type RangeSummary = {
  totals: UsageTotals
  /** The same number of days immediately before the range. */
  previous: UsageTotals
  daily: DayTotals[]
  /** Every model used in the range, highest spend first. */
  models: ModelTotals[]
  /** Models given their own bar segment; the rest fold into OTHER_MODELS. */
  chartModels: string[]
  modelDaily: ModelDay[]
}

export const OTHER_MODELS = '__other__'
const CHART_MODEL_LIMIT = 5

function emptyTotals(): UsageTotals {
  return { quota: 0, tokens: 0, requests: 0 }
}

function addInto(target: UsageTotals, item: QuotaDataItem): void {
  target.quota += Number(item.quota) || 0
  target.tokens += Number(item.token_used) || 0
  target.requests += Number(item.count) || 0
}

export function startOfLocalDay(seconds: number): number {
  const date = new Date(seconds * 1000)
  date.setHours(0, 0, 0, 0)
  return Math.floor(date.getTime() / 1000)
}

/** Step by calendar date, not 24h, so daylight-saving days still line up. */
export function addLocalDays(dayStart: number, days: number): number {
  const date = new Date(dayStart * 1000)
  date.setDate(date.getDate() + days)
  return Math.floor(date.getTime() / 1000)
}

/** Fold the account's hourly per-model rows into per-day totals. */
export function foldDailyTotals(rows: QuotaDataItem[]): Map<number, DayTotals> {
  const byDay = new Map<number, DayTotals>()
  for (const row of rows) {
    const dayStart = startOfLocalDay(Number(row.created_at) || 0)
    let day = byDay.get(dayStart)
    if (!day) {
      day = { dayStart, ...emptyTotals() }
      byDay.set(dayStart, day)
    }
    addInto(day, row)
  }
  return byDay
}

/**
 * Totals, daily series and per-model split for the `days` calendar days that
 * end on `lastDay` (a local day start), plus the period before for deltas.
 */
export function summarizeRange(
  rows: QuotaDataItem[],
  lastDay: number,
  days: number
): RangeSummary {
  const firstDay = addLocalDays(lastDay, -(days - 1))
  const previousFirstDay = addLocalDays(firstDay, -days)
  const rangeEnd = addLocalDays(lastDay, 1)

  const totals = emptyTotals()
  const previous = emptyTotals()
  const dailyMap = new Map<number, DayTotals>()
  const modelMap = new Map<string, ModelTotals>()
  const modelDayQuota = new Map<number, Map<string, number>>()

  for (const row of rows) {
    const createdAt = Number(row.created_at) || 0
    if (createdAt >= previousFirstDay && createdAt < firstDay) {
      addInto(previous, row)
      continue
    }
    if (createdAt < firstDay || createdAt >= rangeEnd) continue

    addInto(totals, row)
    const dayStart = startOfLocalDay(createdAt)
    let day = dailyMap.get(dayStart)
    if (!day) {
      day = { dayStart, ...emptyTotals() }
      dailyMap.set(dayStart, day)
    }
    addInto(day, row)

    const model = row.model_name || 'unknown'
    let modelTotals = modelMap.get(model)
    if (!modelTotals) {
      modelTotals = { model, ...emptyTotals() }
      modelMap.set(model, modelTotals)
    }
    addInto(modelTotals, row)

    let dayModels = modelDayQuota.get(dayStart)
    if (!dayModels) {
      dayModels = new Map()
      modelDayQuota.set(dayStart, dayModels)
    }
    dayModels.set(model, (dayModels.get(model) ?? 0) + (Number(row.quota) || 0))
  }

  const models = [...modelMap.values()].sort(
    (a, b) => b.quota - a.quota || b.tokens - a.tokens
  )
  const chartModels = models
    .slice(0, CHART_MODEL_LIMIT)
    .map((item) => item.model)
  const charted = new Set(chartModels)

  const daily: DayTotals[] = []
  const modelDaily: ModelDay[] = []
  for (let index = 0; index < days; index++) {
    const dayStart = addLocalDays(firstDay, index)
    daily.push(dailyMap.get(dayStart) ?? { dayStart, ...emptyTotals() })
    const byModel: Record<string, number> = {}
    for (const [model, quota] of modelDayQuota.get(dayStart) ?? []) {
      const key = charted.has(model) ? model : OTHER_MODELS
      byModel[key] = (byModel[key] ?? 0) + quota
    }
    modelDaily.push({ dayStart, byModel })
  }

  return { totals, previous, daily, models, chartModels, modelDaily }
}

/**
 * Calendar columns for the activity heatmap: one column per week starting on
 * Sunday, the last column holding today. Days after today are null.
 */
export function buildHeatmapWeeks(
  byDay: Map<number, DayTotals>,
  today: number,
  weeks: number
): Array<Array<DayTotals | null>> {
  const weekday = new Date(today * 1000).getDay()
  const firstDay = addLocalDays(today, -(weekday + (weeks - 1) * 7))
  const columns: Array<Array<DayTotals | null>> = []
  for (let week = 0; week < weeks; week++) {
    const column: Array<DayTotals | null> = []
    for (let day = 0; day < 7; day++) {
      const dayStart = addLocalDays(firstDay, week * 7 + day)
      if (dayStart > today) {
        column.push(null)
      } else {
        column.push(
          byDay.get(dayStart) ?? { dayStart, quota: 0, tokens: 0, requests: 0 }
        )
      }
    }
    columns.push(column)
  }
  return columns
}

/** Intensity bucket 0-4; any activity is at least level 1. */
export function heatLevel(value: number, max: number): number {
  if (value <= 0 || max <= 0) return 0
  return Math.min(4, Math.max(1, Math.ceil((value / max) * 4)))
}

/** Relative change in percent, or null when there is no prior baseline. */
export function percentChange(
  current: number,
  previous: number
): number | null {
  if (previous <= 0) return null
  return ((current - previous) / previous) * 100
}
