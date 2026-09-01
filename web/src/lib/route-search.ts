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
const OMIT_SEARCH_VALUE = Symbol('omit-search-value')

type OmittedSearchValue = typeof OMIT_SEARCH_VALUE

export type SearchField<T> = (
  value: unknown,
  present: boolean
) => T | OmittedSearchValue

type SearchFieldValue<T> = T extends SearchField<infer TValue> ? TValue : never

export type ValidatedSearch<
  TFields extends Record<string, SearchField<unknown>>,
> = {
  [TKey in keyof TFields]?: SearchFieldValue<TFields[TKey]>
}

class SearchValidationError extends TypeError {
  constructor(fieldType: string) {
    super(`Invalid search parameter: expected ${fieldType}`)
    this.name = 'SearchValidationError'
  }
}

function optionalField<T>(
  fieldType: string,
  isValid: (value: unknown) => value is T
): SearchField<T> {
  return (value, present) => {
    if (!present || value === undefined) return OMIT_SEARCH_VALUE
    if (isValid(value)) return value
    throw new SearchValidationError(fieldType)
  }
}

export const optionalString = optionalField(
  'string',
  (value): value is string => typeof value === 'string'
)

export const optionalNumber = optionalField(
  'finite number',
  (value): value is number =>
    typeof value === 'number' && Number.isFinite(value)
)

export const optionalBoolean = optionalField(
  'boolean',
  (value): value is boolean => typeof value === 'boolean'
)

export function optionalEnum<const TValues extends readonly string[]>(
  values: TValues
): SearchField<TValues[number]> {
  const allowedValues = new Set<string>(values)
  return optionalField(
    `one of ${values.join(', ')}`,
    (value): value is TValues[number] =>
      typeof value === 'string' && allowedValues.has(value)
  )
}

export function optionalStringArray(options?: {
  acceptSingle?: boolean
  emptyStringAsUndefined?: boolean
  nullAsUndefined?: boolean
}): SearchField<string[] | undefined> {
  return optionalArray(
    (value): value is string => typeof value === 'string',
    'string array',
    options
  )
}

export function optionalEnumArray<const TValues extends readonly string[]>(
  values: TValues,
  options?: {
    acceptSingle?: boolean
    emptyStringAsUndefined?: boolean
    nullAsUndefined?: boolean
  }
): SearchField<TValues[number][] | undefined> {
  const allowedValues = new Set<string>(values)
  return optionalArray(
    (value): value is TValues[number] =>
      typeof value === 'string' && allowedValues.has(value),
    `array containing one of ${values.join(', ')}`,
    options
  )
}

function optionalArray<TValue>(
  isValidItem: (value: unknown) => value is TValue,
  fieldType: string,
  options?: {
    acceptSingle?: boolean
    emptyStringAsUndefined?: boolean
    nullAsUndefined?: boolean
  }
): SearchField<TValue[] | undefined> {
  return (value, present) => {
    if (!present || value === undefined) return OMIT_SEARCH_VALUE
    if (options?.emptyStringAsUndefined && value === '') {
      return undefined
    }
    if (options?.nullAsUndefined && value === null) {
      return undefined
    }

    const values =
      options?.acceptSingle && !Array.isArray(value) ? [value] : value
    if (Array.isArray(values) && values.every(isValidItem)) return values
    throw new SearchValidationError(fieldType)
  }
}

export function catchInvalid<TValue, TFallback>(
  field: SearchField<TValue>,
  fallback: TFallback
): SearchField<TValue | TFallback> {
  return (value, present) => {
    try {
      return field(value, present)
    } catch (error) {
      if (error instanceof SearchValidationError) return fallback
      throw error
    }
  }
}

export function createSearchValidator<
  const TFields extends Record<string, SearchField<unknown>>,
>(fields: TFields) {
  return (search: Record<string, unknown>): ValidatedSearch<TFields> => {
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(fields)) {
      const field = fields[key]
      const parsed = field(search[key], Object.hasOwn(search, key))
      if (parsed !== OMIT_SEARCH_VALUE) result[key] = parsed
    }
    return result as ValidatedSearch<TFields>
  }
}
