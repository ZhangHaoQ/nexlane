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
import * as z from 'zod'

/**
 * IMPORTANT: react-hook-form 7 interprets dotted `name` strings as nested
 * paths. If we declare the schema with literal flat keys like
 * `'payload_log_setting.enabled'`, the form state diverges from what zod
 * validates and saves silently turn into no-ops. So we model the form
 * internally with proper nested objects and only flatten back to the
 * server-side key format right before persisting.
 */
export const payloadLogSchema = z.object({
  payload_log_setting: z.object({
    enabled: z.boolean(),
    dir: z.string(),
    max_body_kb: z.coerce.number().min(1),
    max_file_size_mb: z.coerce.number().min(1),
    max_backups: z.coerce.number().min(0),
    max_age_days: z.coerce.number().min(0),
    compress: z.boolean(),
    queue_size: z.coerce.number().min(1),
  }),
})

export type PayloadLogFormInput = z.input<typeof payloadLogSchema>
export type PayloadLogFormValues = z.output<typeof payloadLogSchema>
