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

/**
 * Accent colors for catalog cards, keyed by fragments of the vendor name or
 * icon key. Only a tint is used; no vendor artwork is reproduced.
 */
const VENDOR_ACCENTS: [string, string][] = [
  ['anthropic', '#d97757'],
  ['claude', '#d97757'],
  ['openai', '#10a37f'],
  ['gpt', '#10a37f'],
  ['bytedance', '#5b6cff'],
  ['doubao', '#5b6cff'],
  ['volcengine', '#5b6cff'],
  ['google', '#4285f4'],
  ['gemini', '#4285f4'],
  ['deepseek', '#4d6bfe'],
  ['qwen', '#7c6cf2'],
  ['alibaba', '#ff6a00'],
  ['aliyun', '#ff6a00'],
  ['moonshot', '#3b82f6'],
  ['kimi', '#3b82f6'],
  ['zhipu', '#3859ff'],
  ['glm', '#3859ff'],
  ['xai', '#a1a1aa'],
  ['grok', '#a1a1aa'],
  ['meta', '#0866ff'],
  ['llama', '#0866ff'],
  ['mistral', '#fa520f'],
  ['minimax', '#e2167e'],
  ['baidu', '#2932e1'],
  ['wenxin', '#2932e1'],
  ['tencent', '#0052d9'],
  ['hunyuan', '#0052d9'],
  ['cohere', '#39594d'],
  ['stepfun', '#0ea5e9'],
]

/** Brand tint for a vendor, or a stable hue derived from its name. */
export function getVendorAccent(...keys: (string | undefined)[]): string {
  const haystack = keys.filter(Boolean).join(' ').toLowerCase()
  const match = VENDOR_ACCENTS.find(([fragment]) => haystack.includes(fragment))
  if (match) return match[1]
  let hash = 0
  for (const char of haystack) {
    hash = (hash * 31 + char.charCodeAt(0)) % 360
  }
  return `oklch(0.68 0.14 ${hash})`
}
