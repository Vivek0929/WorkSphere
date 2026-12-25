import { api, clearAuthTokens, setAuthTokens } from './api'
import type { LoginPayload, RegisterPayload, User } from '@/types/models'
import { unwrapData } from '@/utils/apiResponse'

function extractAndStoreTokens(payload: unknown): void {
  if (!payload || typeof payload !== 'object') return
  const root = payload as Record<string, unknown>
  const nested = (root.data && typeof root.data === 'object' ? root.data : root) as Record<
    string,
    unknown
  >
  const accessToken =
    (typeof nested.accessToken === 'string' && nested.accessToken) ||
    (typeof nested.token === 'string' && nested.token) ||
    undefined
  const refreshToken =
    typeof nested.refreshToken === 'string' ? nested.refreshToken : undefined

  if (accessToken || refreshToken) {
    setAuthTokens({ accessToken, refreshToken })
  }
}

export const authService = {
  async register(data: RegisterPayload) {
    const res = await api.post('/auth/register', data)
    extractAndStoreTokens(res.data)
    return unwrapData<{ user?: User; message?: string }>(res.data)
  },

  async login(data: LoginPayload) {
    const res = await api.post('/auth/login', data)
    extractAndStoreTokens(res.data)
    return unwrapData<{ user?: User; message?: string }>(res.data)
  },

  async logout() {
    try {
      await api.post('/auth/logout')
    } finally {
      clearAuthTokens()
    }
  },

  async refreshToken(refreshToken?: string) {
    const res = await api.post('/auth/refresh-token', refreshToken ? { refreshToken } : {})
    extractAndStoreTokens(res.data)
    return unwrapData<Record<string, unknown>>(res.data)
  },

  async forgotPassword(email: string) {
    const res = await api.post('/auth/forgot-password', { email })
    return unwrapData<{ message?: string }>(res.data)
  },

  async resetPassword(data: { token: string; password: string }) {
    const res = await api.post('/auth/reset-password', data)
    return unwrapData<{ message?: string }>(res.data)
  },

  async changePassword(data: { currentPassword: string; newPassword: string }) {
    const res = await api.post('/auth/change-password', data)
    return unwrapData<{ message?: string }>(res.data)
  },

  async verifyEmail(token: string) {
    const res = await api.post('/auth/verify-email', { token })
    return unwrapData<{ message?: string }>(res.data)
  },

  async resendVerification(email: string) {
    const res = await api.post('/auth/resend-verification', { email })
    return unwrapData<{ message?: string }>(res.data)
  },

  async getMe(): Promise<User> {
    const res = await api.get('/auth/me')
    const data = unwrapData<User | { user: User }>(res.data)
    if ('user' in data && data.user) {
      return {
        ...data.user,
        id: data.user.id || data.user._id || '',
      }
    }
    return data as User
  },
}
