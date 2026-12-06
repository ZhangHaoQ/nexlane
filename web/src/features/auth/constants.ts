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
import { z } from 'zod'

// ============================================================================
// Form Schemas
// ============================================================================

export const loginFormSchema = z.object({
  username: z.string().min(1, 'Please enter your username or email'),
  password: z.string().min(1, 'Please enter your password'),
})

export const registerFormSchema = z
  .object({
    username: z.string().min(1, 'Please enter your username'),
    email: z.string().optional(),
    password: z
      .string()
      .min(1, 'Please enter your password')
      .min(8, 'Password must be between 8 and 20 characters')
      .max(20, 'Password must be at most 20 characters long'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ['confirmPassword'],
  })

export const forgotPasswordFormSchema = z.object({
  email: z.string().email({
    message: 'Please enter a valid email address',
  }),
})

export const otpFormSchema = z.object({
  otp: z.string().min(1, 'Please enter a code.'),
})

// ============================================================================
// Validation Constants
// ============================================================================

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 20
export const OTP_LENGTH = 6
export const BACKUP_CODE_LENGTH = 9 // XXXX-XXXX format
export const BACKUP_CODE_REGEX = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/i
export const OTP_REGEX = /^\d{6}$/

// ============================================================================
// Countdown Constants
// ============================================================================

export const EMAIL_VERIFICATION_COUNTDOWN = 30 // seconds
export const PASSWORD_RESET_COUNTDOWN = 30 // seconds

// ============================================================================
// OAuth Constants
// ============================================================================

export const OAUTH_BIND_CALLBACK_MESSAGE = 'oauth:binding:callback'
export const OAUTH_BIND_RESULT_MESSAGE = 'oauth:binding:result'
export const TELEGRAM_BIND_RESULT_MESSAGE = 'telegram:binding:result'

// ============================================================================
// Auth form control sizing (shared by every auth page form)
// ============================================================================

export const AUTH_INPUT_CLASS = 'h-11 rounded-xl'
export const AUTH_PASSWORD_INPUT_CLASS = '[&_input]:h-11 [&_input]:rounded-xl'
/*
  Floating labels, adapted from the Bencho "Label input" block
  (https://bencho.dev/blocks/label-input, MIT, Copyright (c) 2026 Lorenzo
  Cabra): the label rests inside the field like a placeholder and lifts into
  the top edge on focus or once the field has a value. The field needs
  placeholder=' ' so :placeholder-shown can tell empty from filled; the label
  comes after the control so plain and password inputs work the same.
*/
export const AUTH_FLOATING_ITEM_CLASS = 'group relative'
export const AUTH_FLOATING_LABEL_CLASS =
  'text-muted-foreground pointer-events-none absolute start-3 top-[1.375rem] z-10 origin-[0_50%] -translate-y-1/2 rounded-sm px-1 font-normal transition-[top,scale,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:bg-background group-focus-within:text-foreground group-focus-within:top-0 group-focus-within:scale-[0.82] group-has-[input:not(:placeholder-shown)]:bg-background group-has-[input:not(:placeholder-shown)]:top-0 group-has-[input:not(:placeholder-shown)]:scale-[0.82] motion-reduce:transition-none'
export const AUTH_SUBMIT_CLASS =
  'mt-2 h-11 w-full justify-center gap-2 rounded-full'
export const AUTH_SECONDARY_BUTTON_CLASS =
  'h-11 w-full justify-center gap-2 rounded-xl'
