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
import { SITE_ORIGIN } from '@/lib/site-identity'

/** OpenAI-compatible page copy keyed by its English source string; resolve with t() at render. */

export const PYTHON_EXAMPLE = `from openai import OpenAI

client = OpenAI(
    api_key="YOUR_NEXLANE_API_KEY",
    base_url="${SITE_ORIGIN}/v1",
)

response = client.chat.completions.create(
    model="replace-with-model-id",
    messages=[
        {"role": "system", "content": "Stay in character."},
        {"role": "user", "content": "Continue the scene."},
    ],
)

print(response.choices[0].message.content)`

export const ENDPOINT_FACTS = [
  { label: 'Base URL', value: `${SITE_ORIGIN}/v1` },
  { label: 'Chat endpoint', value: 'POST /v1/chat/completions' },
  { label: 'Authentication', value: 'Authorization: Bearer <API_KEY>' },
] as const

/** Descriptions may reference the {{baseUrl}} interpolation value. */
export const MIGRATION_STEPS = [
  {
    title: 'Replace the base URL',
    description:
      'Point the client at {{baseUrl}}. Keep the API request on your server, not in browser or mobile client code.',
  },
  {
    title: 'Use a Nexlane API key',
    description:
      'Create a separate key for each environment, store it as a server-side secret, and revoke it when the environment is retired.',
  },
  {
    title: 'Choose an available model ID',
    description:
      'Copy the exact model ID from the current catalog. Review endpoints, context, capabilities, and token pricing before testing.',
  },
  {
    title: 'Validate the behavior you depend on',
    description:
      'Test streaming, tools, JSON output, error handling, context limits, and model-specific parameters with representative requests.',
  },
] as const

type CompatibilityRow = {
  item: string
  familiar: string
  review: string
  /** Verbatim identifiers and URLs that must not go through t(). */
  verbatim?: { familiar?: boolean; review?: boolean }
}

export const COMPATIBILITY_ROWS: CompatibilityRow[] = [
  {
    item: 'Client method',
    familiar: 'client.chat.completions.create(...)',
    review: 'Keep the Chat Completions request shape shown here.',
    verbatim: { familiar: true },
  },
  {
    item: 'Base URL',
    familiar: 'OpenAI service URL',
    review: `${SITE_ORIGIN}/v1`,
    verbatim: { review: true },
  },
  {
    item: 'Authentication',
    familiar: 'Bearer API key',
    review: 'Use a Nexlane API key from your account.',
  },
  {
    item: 'Model',
    familiar: 'Provider model name',
    review: 'Use an exact ID from the Nexlane model catalog.',
  },
  {
    item: 'Advanced behavior',
    familiar: 'Streaming, tools, JSON, limits',
    review: 'Confirm support on the selected model before production.',
  },
]

export const MODEL_LEVEL_CHECKS = [
  'Send the same prompt and sampling settings to each candidate.',
  'Confirm context limits, streaming, tools, and structured output separately.',
  'Record input tokens, output tokens, retries, latency, and errors.',
  'Keep a tested fallback model and avoid assuming identical output style.',
] as const
