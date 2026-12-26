import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import { normalizeApiError } from './apiError'

function makeAxiosError(
  status: number | null,
  data?: unknown,
): AxiosError {
  const headers = new AxiosHeaders()
  const error = new AxiosError('Request failed with status code ' + status, 'ERR_BAD_REQUEST')
  if (status !== null) {
    error.response = {
      status,
      statusText: '',
      headers,
      config: { headers },
      data,
    }
  }
  return error
}

describe('normalizeApiError', () => {
  it('uses the server message from an AxiosError instead of the generic Axios message', () => {
    const err = makeAxiosError(401, {
      success: false,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password',
    })
    const result = normalizeApiError(err)
    expect(result.status).toBe(401)
    expect(result.message).toBe('Invalid email or password')
    expect(result.code).toBe('INVALID_CREDENTIALS')
  })

  it('keeps field errors from the server response', () => {
    const err = makeAxiosError(400, {
      success: false,
      code: 'VALIDATION_FAILED',
      message: 'Validation failed',
      errors: [{ field: 'endDate', message: 'End date must be after start date', location: 'body' }],
    })
    const result = normalizeApiError(err)
    expect(result.errors).toEqual([
      { field: 'endDate', message: 'End date must be after start date' },
    ])
  })

  it('falls back to the status message when the server message is missing', () => {
    const err = makeAxiosError(404, { success: false })
    expect(normalizeApiError(err).message).toBe('This record was not found or was deleted.')
  })

  it('falls back to the code message when the server message is missing', () => {
    const err = makeAxiosError(400, { success: false, code: 'ORGANIZATION_REQUIRED' })
    expect(normalizeApiError(err).message).toBe('Select an organization to continue.')
  })

  it('returns the network message when there is no response', () => {
    const err = new AxiosError('Network Error', 'ERR_NETWORK')
    const result = normalizeApiError(err)
    expect(result.status).toBe(0)
    expect(result.message).toBe(
      'Unable to reach the WorkSphere server. Check your connection or backend status.',
    )
  })

  it('returns an existing ApiError object unchanged', () => {
    const apiErr = { status: 403, message: 'Access denied', code: 'FORBIDDEN' }
    expect(normalizeApiError(apiErr)).toBe(apiErr)
  })

  it('maps an unknown error instance to its message', () => {
    expect(normalizeApiError(new Error('boom')).message).toBe('boom')
  })
})
