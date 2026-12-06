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

/** Words whose brand casing is not plain title case. */
const WORD_CASING: Record<string, string> = {
  ai: 'AI',
  api: 'API',
  chatgpt: 'ChatGPT',
  dall: 'DALL·E',
  deepseek: 'DeepSeek',
  ernie: 'ERNIE',
  glm: 'GLM',
  gpt: 'GPT',
  hd: 'HD',
  llama: 'Llama',
  minimax: 'MiniMax',
  moe: 'MoE',
  ocr: 'OCR',
  openai: 'OpenAI',
  qwq: 'QwQ',
  qvq: 'QVQ',
  tts: 'TTS',
  vl: 'VL',
  xai: 'xAI',
}

/** Brands written as one hyphenated word with their version: GPT-4o. */
const HYPHENATED_BRANDS = new Set(['GPT', 'DALL·E'])

const DATE_SUFFIX = /(?:[-_](?:\d{6}|\d{8}|\d{4}-\d{2}-\d{2}))$/
const VERSION_PART = /^\d{1,2}$/

function formatWord(word: string): string {
  const lower = word.toLowerCase()
  if (WORD_CASING[lower]) return WORD_CASING[lower]
  // Sizes and context windows: 35b, a3b, 128k, 1.5t.
  if (/^a?\d+(?:\.\d+)?[bkmt]$/.test(lower)) return lower.toUpperCase()
  // Reasoning series stay lowercase (o1, o3, o4); other letter+digit ids
  // such as r1, v3 or k2 read as upper case.
  if (/^o\d+$/.test(lower)) return lower
  if (/^[a-z]\d+(?:\.\d+)?$/.test(lower)) return lower.toUpperCase()
  if (/^\d/.test(lower)) return lower
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

/**
 * Reader-friendly name for a model ID, e.g. `doubao-seedance-2-0-fast-260128`
 * becomes `Doubao Seedance 2.0 Fast` and `gpt-4o-mini` becomes `GPT-4o Mini`.
 * The raw ID stays the API identifier; this is for display only.
 */
export function getModelDisplayName(modelId: string): string {
  const base = modelId.trim().split('/').pop() ?? ''
  const withoutDate = base.replace(DATE_SUFFIX, '') || base
  const parts = withoutDate.split(/[-_\s]+/).filter(Boolean)

  const words: string[] = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    const previous = words.at(-1)
    // Join split version numbers: 2-0 → 2.0, 3-5 → 3.5.
    if (
      VERSION_PART.test(part) &&
      VERSION_PART.test(parts[i - 1] ?? '') &&
      previous &&
      /^\d+$/.test(previous.split(/[.-]/).pop() ?? '')
    ) {
      words[words.length - 1] = `${previous}.${part}`
      continue
    }
    const word = formatWord(part)
    if (previous && HYPHENATED_BRANDS.has(previous) && /^\d/.test(word)) {
      words[words.length - 1] = `${previous}-${word}`
      continue
    }
    words.push(word)
  }
  return words.join(' ') || modelId
}

/**
 * Display names for a list of model IDs, keyed by ID. When two IDs read the
 * same (dated snapshots such as `gpt-4o-2024-05-13` and `gpt-4o-2024-08-06`),
 * those keep their raw ID so a picker never shows two identical options.
 */
export function getModelDisplayNames(modelIds: string[]): Map<string, string> {
  const counts = new Map<string, number>()
  for (const id of modelIds) {
    const name = getModelDisplayName(id)
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  const names = new Map<string, string>()
  for (const id of modelIds) {
    const name = getModelDisplayName(id)
    names.set(id, (counts.get(name) ?? 0) > 1 ? id : name)
  }
  return names
}
