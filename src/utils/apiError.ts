import axios from 'axios'
import type { ApiError, ApiFieldError } from '@/types/common'

const STATUS_FALLBACKS: Record<number, string> = {
  400: 'Please check your input and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'This record conflicts with an existing resource.',
  422: 'The submitted data could not be processed.',
  429: 'Too many requests. Please wait a moment and retry.',
  500: 'An unexpected server error occurred. Please try again later.',
}

export function normalizeApiError(error: unknown): ApiError {
  if (isApiError(error)) {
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
        field: typeof record.field === 'string' ? record.field : (typeof record.path === 'string' ? record.path : undefined),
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

    return {
      status,
      message: serverMessage || STATUS_FALLBACKS[status] || 'Request failed.',
      code: typeof data?.code === 'string' ? data.code : undefined,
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
