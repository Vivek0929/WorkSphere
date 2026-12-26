import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { env } from '@/config/env'
import { normalizeApiError } from '@/utils/apiError'
import { parseBlobErrorBody } from '@/utils/blobError'

const ACCESS_TOKEN_KEY = 'worksphere_access_token'
const REFRESH_TOKEN_KEY = 'worksphere_refresh_token'
const ORG_ID_KEY = 'worksphere_organization_id'

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setAuthTokens(tokens: {
  accessToken?: string | null
  refreshToken?: string | null
}): void {
  if (tokens.accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken)
  }
  if (tokens.refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  }
}

export function clearAuthTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

export function getActiveOrganizationId(): string | null {
  return localStorage.getItem(ORG_ID_KEY)
}

export function setActiveOrganizationId(orgId: string | null): void {
  if (orgId) {
    localStorage.setItem(ORG_ID_KEY, orgId)
  } else {
    localStorage.removeItem(ORG_ID_KEY)
  }
}

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: env.authMode !== 'bearer',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
})

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken()
  if (token && env.authMode !== 'cookie') {
    config.headers.Authorization = `Bearer ${token}`
  }
  const activeOrgId = getActiveOrganizationId()
  if (activeOrgId && !config.headers['x-organization-id']) {
    config.headers['x-organization-id'] = activeOrgId
  }
  return config
})

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

let isRefreshing = false
let pendingQueue: Array<{
  resolve: (token: string | null) => void
  reject: (err: unknown) => void
}> = []

function processQueue(error: unknown, token: string | null): void {
  for (const item of pendingQueue) {
    if (error) {
      item.reject(error)
    } else {
      item.resolve(token)
    }
  }
  pendingQueue = []
}

const AUTH_SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh-token',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
  '/auth/resend-verification',
]

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    // Blob responses (downloads/exports) carry a JSON error body as a Blob.
    await parseBlobErrorBody(error)

    const originalRequest = error.config as RetryableRequestConfig | undefined
    const status = error.response?.status

    const requestUrl = originalRequest?.url || ''
    const shouldSkipRefresh = AUTH_SKIP_REFRESH_PATHS.some((path) =>
      requestUrl.includes(path),
    )

    if (status === 401 && originalRequest && !originalRequest._retry && !shouldSkipRefresh) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: (token) => {
              if (token && originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`
              }
              resolve(api(originalRequest))
            },
            reject,
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshToken = getRefreshToken()
        const response = await axios.post(
          `${env.apiBaseUrl}/auth/refresh-token`,
          refreshToken ? { refreshToken } : {},
          { withCredentials: env.authMode !== 'bearer' },
        )

        const data = (response.data?.data ?? response.data) as Record<string, unknown> | undefined
        const newAccessToken =
          (typeof data?.accessToken === 'string' && data.accessToken) ||
          (typeof data?.token === 'string' && data.token) ||
          null
        const newRefreshToken =
          typeof data?.refreshToken === 'string' ? data.refreshToken : null

        if (newAccessToken || newRefreshToken) {
          setAuthTokens({ accessToken: newAccessToken, refreshToken: newRefreshToken })
        }

        processQueue(null, newAccessToken)
        if (newAccessToken && originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        }
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        const normalizedRefreshError = normalizeApiError(refreshError)
        const refreshStatus = normalizedRefreshError.status
        // Only clear the session on an auth rejection. Network/server errors keep the token.
        if (refreshStatus === 401 || refreshStatus === 403) {
          clearAuthTokens()
          unauthorizedHandler?.()
        }
        return Promise.reject(normalizedRefreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(normalizeApiError(error))
  },
)
