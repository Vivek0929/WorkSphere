import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { normalizeApiError } from '@/utils/apiError'

export interface ApplyServerErrorsResult {
  handled: boolean
  messages: string[]
}

/**
 * Map server `errors[]` onto react-hook-form fields.
 * Errors without a matching input are returned so the form can show them inline.
 */
export function applyServerErrors<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  fieldNames?: ReadonlyArray<string>,
): ApplyServerErrorsResult {
  const apiErr = normalizeApiError(err)
  const messages: string[] = []
  let mapped = false

  const items = apiErr.errors ?? []
  for (const item of items) {
    const rawField = item.field?.split('.')[0]?.split('[')[0]
    const isKnown =
      Boolean(rawField) && (!fieldNames || fieldNames.includes(rawField as string))
    if (rawField && isKnown) {
      setError(rawField as Path<T>, { type: 'server', message: item.message })
      mapped = true
    } else {
      messages.push(item.message)
    }
  }

  if (!mapped && messages.length === 0) {
    messages.push(apiErr.message)
  }

  return { handled: mapped, messages }
}

export function firstFormErrorMessage(err: unknown): string {
  const apiErr = normalizeApiError(err)
  if (apiErr.errors && apiErr.errors.length > 0) {
    return apiErr.errors.map((e) => e.message).join(' ')
  }
  return apiErr.message
}
