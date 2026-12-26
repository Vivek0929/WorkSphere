import axios from 'axios'
import type { ApiError, ApiFieldError } from '@/types/common'

const STATUS_FALLBACKS: Record<number, string> = {
  400: 'Please check your input and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'This record was not found or was deleted.',
  409: 'This record conflicts with an existing resource.',
  413: 'The file is too large. Please upload a smaller file.',
  422: 'The submitted data could not be processed.',
  429: 'Too many requests. Please wait a moment and retry.',
  500: 'Something went wrong on our side. Please try again.',
}

const CODE_FALLBACKS: Record<string, string> = {
  VALIDATION_FAILED: 'Please check your input and try again.',
  ORGANIZATION_REQUIRED: 'Select an organization to continue.',
  MULTIPLE_ORGANIZATIONS:
    'This email belongs to multiple organizations. Please provide your organization slug.',
  UNAUTHENTICATED: 'Your session has expired. Please sign in again.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  ACCOUNT_INACTIVE: 'Your account or organization is not active. Please contact your administrator.',
  NOT_FOUND: 'This record was not found or was deleted.',
  CONFLICT: 'This record conflicts with an existing resource.',
  PAYLOAD_TOO_LARGE: 'The file is too large. Please upload a smaller file.',
  ACCOUNT_LOCKED: 'Your account is locked. Please try again later.',
  RATE_LIMITED: 'Too many requests. Please wait a moment and retry.',
  INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
}

export function normalizeApiError(error: unknown): ApiError {
  // AxiosError has `status` and `message` too, so check it first.
  if (!axios.isAxiosError(error) && isApiError(error)) {
    return error
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0
    const data = error.response?.data as Record<string, unknown> | undefined

    if (!error.response) {
      return {
        status: 0,
        message: 'Unable to reach the WorkSphere server. Check your connection or backend status.',
        code: 'NETWORK_ERROR',
      }
    }

    const rawErrors = Array.isArray(data?.errors) ? data.errors : undefined
    const errors: ApiFieldError[] | undefined = rawErrors?.map((item) => {
      if (typeof item === 'string') {
        return { message: item }
      }
      const record = item as Record<string, unknown>
      return {
        field:
          typeof record.field === 'string'
            ? record.field
            : typeof record.path === 'string'
              ? record.path
              : undefined,
        message:
          typeof record.message === 'string'
            ? record.message
            : typeof record.msg === 'string'
              ? record.msg
              : 'Invalid value',
      }
    })

    const serverMessage =
      typeof data?.message === 'string'
        ? data.message
        : typeof data?.error === 'string'
          ? data.error
          : undefined

    const code = typeof data?.code === 'string' ? data.code : undefined

    return {
      status,
      message:
        serverMessage ||
        (code && CODE_FALLBACKS[code]) ||
        STATUS_FALLBACKS[status] ||
        'Request failed.',
      code,
      errors,
    }
  }

  if (error instanceof Error) {
    return {
      status: 0,
      message: error.message || 'An unexpected error occurred.',
    }
  }

  return {
    status: 0,
    message: 'An unexpected error occurred.',
  }
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    'message' in value &&
    typeof (value as ApiError).message === 'string'
  )
}

export function isUnreachableError(error: unknown): boolean {
  const normalized = normalizeApiError(error)
  return normalized.status === 0 || normalized.status >= 500
}
