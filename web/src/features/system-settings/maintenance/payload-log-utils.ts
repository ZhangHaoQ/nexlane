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
import type { PayloadLogEntry } from '../types'

export const PAYLOAD_LOG_VIEWER_MAX_ENTRIES = 100

/**
 * 条目去重键：live 推送与 recent 拉取可能重叠（SSE 先连、recent 后到的合并窗口），
 * 同一请求产生的内容完全一致，用复合键去重。
 */
export function payloadEntryKey(entry: PayloadLogEntry): string {
  return `${entry.time}|${entry.request_id ?? ''}|${entry.path}|${entry.status}`
}

/**
 * 合并多个来源的条目：按去重键去重，按时间倒序（新在前），
 * 并截断到查看器上限。time 为 RFC3339Nano 字符串，同一时区偏移下可按字典序比较。
 */
export function mergePayloadEntries(
  ...lists: PayloadLogEntry[][]
): PayloadLogEntry[] {
  const byKey = new Map<string, PayloadLogEntry>()
  for (const list of lists) {
    for (const entry of list) {
      byKey.set(payloadEntryKey(entry), entry)
    }
  }
  return [...byKey.values()]
    .sort((a, b) => b.time.localeCompare(a.time))
    .slice(0, PAYLOAD_LOG_VIEWER_MAX_ENTRIES)
}

/** 状态码对应的徽标样式：2xx 正常、4xx 警告、5xx 错误。 */
export function payloadStatusVariant(
  status: number
): 'default' | 'warning' | 'destructive' | 'outline' {
  if (status >= 200 && status < 300) return 'default'
  if (status >= 400 && status < 500) return 'warning'
  if (status >= 500) return 'destructive'
  return 'outline'
}

/** 请求/响应体展示：合法 JSON 美化输出，否则按原文展示。 */
export function formatPayloadBody(body: string | undefined): string {
  if (!body) return ''
  const trimmed = body.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return body
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return body
  }
}
