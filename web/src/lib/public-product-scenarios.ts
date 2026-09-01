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
export const PUBLIC_PRODUCT_SCENARIOS = [
  {
    title: 'Roleplay',
    linkLabel: 'Roleplay AI API',
    description: 'Prioritize persona rules, scene state, and creative pacing.',
    priorities: ['Persona', 'Scene continuity', 'Pacing'],
    href: '/roleplay-ai-api',
  },
  {
    title: 'Character chat',
    linkLabel: 'Character Chat API',
    description: 'Compare voice stability, context use, and response variety.',
    priorities: ['Voice', 'Context', 'Repetition'],
    href: '/character-chat-api',
  },
  {
    title: 'AI companion',
    linkLabel: 'AI Companion API',
    description:
      'Balance tone, latency, user agency, safety, and session cost.',
    priorities: ['Tone', 'Latency', 'Session cost'],
    href: '/ai-companion-api',
  },
] as const

export const RANKINGS_PRODUCT_GUIDE_COPY = {
  title: 'Turn ranking activity into a product test',
  description:
    'Use active models to build a shortlist, then open the guide closest to your product and test the conversation behaviors that matter to your users.',
} as const
