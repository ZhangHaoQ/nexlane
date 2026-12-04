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
import { KeyRound, ListChecks, MessageSquareCode } from 'lucide-react'

import { SITE_ORIGIN } from '@/lib/site-identity'

/** Developer-page copy keyed by its English source string; resolve with t() at render. */

export const CURL_REQUEST = `export NEXLANE_API_KEY="replace-with-your-key"

curl ${SITE_ORIGIN}/v1/chat/completions \\
  -H "Authorization: Bearer $NEXLANE_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "replace-with-model-id",
    "messages": [
      {
        "role": "system",
        "content": "Stay in character and never speak for the user."
      },
      {
        "role": "user",
        "content": "Start the scene at the last train platform."
      }
    ]
  }'`

export const PYTHON_REQUEST = `import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["NEXLANE_API_KEY"],
    base_url="${SITE_ORIGIN}/v1",
)

response = client.chat.completions.create(
    model="replace-with-model-id",
    messages=[
        {
            "role": "system",
            "content": "Stay in character and never speak for the user.",
        },
        {
            "role": "user",
            "content": "Start the scene at the last train platform.",
        },
    ],
)

print(response.choices[0].message.content)`

export const ENDPOINT_FACTS = [
  { label: 'Base URL', value: `${SITE_ORIGIN}/v1` },
  { label: 'Chat endpoint', value: 'POST /v1/chat/completions' },
  { label: 'Authentication', value: 'Authorization: Bearer <API_KEY>' },
] as const

export const CONSOLE_WORKFLOW = [
  {
    icon: ListChecks,
    title: 'Compare models with the request in mind',
    description:
      'Review current input and output pricing, context details, endpoints, capabilities, and availability. Copy the exact model ID only after it fits the prompt and parameters you plan to send.',
    link: { label: 'Browse the model catalog', href: '/pricing' },
  },
  {
    icon: KeyRound,
    title: 'Keep environments on separate API keys',
    description:
      'Create clearly named credentials for development and production, apply the available controls, and revoke a key when it should no longer send traffic.',
    link: { label: 'Manage API keys', href: '/keys' },
  },
  {
    icon: MessageSquareCode,
    title: 'Trace model usage after each request',
    description:
      'Use the recorded model, input and output tokens, cost, timing, and request ID to investigate unexpected behavior and estimate the cost of a complete conversation.',
    link: { label: 'Review usage records', href: '/usage-logs' },
  },
] as const

export const CLIENT_PRACTICES = [
  'Use server-side environment variables or a secret manager.',
  'Keep the system message separate from user content.',
  'Handle non-success responses, timeouts, and empty outputs.',
] as const

export const PRODUCTION_CHECKLIST = [
  {
    icon: KeyRound,
    title: 'Separate development and production keys',
    description:
      'Use distinct credentials, set appropriate limits, rotate exposed keys, and avoid sharing one key across unrelated products.',
  },
  {
    icon: MessageSquareCode,
    title: 'Test realistic multi-turn conversations',
    description:
      'Compare candidates with the same character rules, sampling settings, history length, correction cases, and review criteria.',
  },
  {
    icon: ListChecks,
    title: 'Measure full-session cost and failure handling',
    description:
      'Include input history, output length, retries, timeouts, moderation, and fallbacks in the cost and reliability plan.',
  },
] as const
