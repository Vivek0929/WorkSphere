import { api, clearAuthTokens, getRefreshToken, setAuthTokens } from './api'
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

interface MePayload {
  user?: User
  role?: { name?: string; label?: string; permissions?: string[] }
  permissions?: string[]
}

function normalizeUserRecord(
  rawUser: User,
  permissions?: string[],
  roleLabel?: string,
): User {
  const id = rawUser.id || rawUser._id || ''
  const firstName = rawUser.firstName || ''
  const lastName = rawUser.lastName || ''
  const name =
    rawUser.name ||
    rawUser.fullName ||
    `${firstName} ${lastName}`.trim() ||
    rawUser.email

  const orgObj =
    rawUser.organization && typeof rawUser.organization === 'object'
      ? {
          ...rawUser.organization,
          id: rawUser.organization.id || rawUser.organization._id || '',
        }
      : null

  const organizationId =
    rawUser.organizationId ||
    orgObj?.id ||
    (typeof rawUser.organization === 'string' ? rawUser.organization : undefined)

  const departmentId =
    rawUser.departmentId ||
    (rawUser.department && typeof rawUser.department === 'object'
      ? rawUser.department.id || rawUser.department._id
      : typeof rawUser.department === 'string'
        ? rawUser.department
        : undefined)

  return {
    ...rawUser,
    id,
    name,
    firstName,
    lastName,
    roleLabel: roleLabel || rawUser.roleLabel,
    permissions:
      Array.isArray(permissions) && permissions.length > 0
        ? permissions
        : rawUser.permissions,
    avatar: rawUser.avatar || rawUser.avatarUrl,
    jobTitle: rawUser.jobTitle || rawUser.designation,
    organization: orgObj,
    organizationId,
    departmentId,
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
    const refreshToken = getRefreshToken()
    try {
      await api.post('/auth/logout', refreshToken ? { refreshToken } : {})
    } finally {
      clearAuthTokens()
    }
  },

  async refreshToken(refreshToken?: string) {
    const res = await api.post('/auth/refresh-token', refreshToken ? { refreshToken } : {})
    extractAndStoreTokens(res.data)
    return unwrapData<Record<string, unknown>>(res.data)
  },

  async forgotPassword(email: string, org?: { organizationId?: string; organizationSlug?: string }) {
    const res = await api.post('/auth/forgot-password', { email, ...org })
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

  async resendVerification() {
    const res = await api.post('/auth/resend-verification')
    return unwrapData<{ message?: string }>(res.data)
  },

  async getMe(): Promise<User> {
    const res = await api.get('/auth/me')
    const data = unwrapData<MePayload | User>(res.data)
    if (data && typeof data === 'object' && 'user' in data && data.user) {
      const permissions =
        (Array.isArray(data.permissions) ? data.permissions : undefined) ??
        (Array.isArray(data.role?.permissions) ? data.role?.permissions : undefined)
      return normalizeUserRecord(data.user, permissions, data.role?.label)
    }
    return normalizeUserRecord(data as User)
  },
}
