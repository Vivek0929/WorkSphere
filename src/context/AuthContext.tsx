import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  clearAuthTokens,
  getActiveOrganizationId,
  setActiveOrganizationId,
  setUnauthorizedHandler,
} from '@/services/api'
import { authService } from '@/services/auth.service'
import { ROLES } from '@/constants/roles'
import {
  hasAllPermissions as checkAllPermissions,
  hasAnyPermission as checkAnyPermission,
  hasPermission as checkPermission,
  resolveEffectivePermissions,
} from '@/constants/permissions'
import type { LoginPayload, OrganizationRef, RegisterPayload, User } from '@/types/models'

interface AuthContextValue {
  user: User | null
  permissions: string[]
  isAuthenticated: boolean
  isLoading: boolean
  activeOrganizationId: string | null
  organizations: OrganizationRef[]
  setOrganizationId: (id: string | null) => void
  login: (payload: LoginPayload) => Promise<User>
  register: (payload: RegisterPayload) => Promise<{ user?: User; message?: string }>
  logout: () => Promise<void>
  refreshUser: () => Promise<User | null>
  hasPermission: (permission: string) => boolean
  hasAnyPermission: (permissions: string[]) => boolean
  hasAllPermissions: (permissions: string[]) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(() =>
    getActiveOrganizationId(),
  )

  const syncOrganizationContext = useCallback((loadedUser: User | null) => {
    if (!loadedUser) return
    const current = getActiveOrganizationId()

    if (loadedUser.role === ROLES.SUPER_ADMIN) {
      return
    }

    const ownOrg =
      loadedUser.organizationId ||
      loadedUser.organization?.id ||
      loadedUser.organization?._id ||
      loadedUser.organizations?.[0]?.id ||
      loadedUser.organizations?.[0]?._id ||
      null

    if (ownOrg && current !== ownOrg) {
      setActiveOrganizationId(ownOrg)
      setActiveOrgIdState(ownOrg)
    }
  }, [])

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const me = await authService.getMe()
      setUser(me)
      syncOrganizationContext(me)
      return me
    } catch {
      setUser(null)
      return null
    }
  }, [syncOrganizationContext])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
      setActiveOrganizationId(null)
      setActiveOrgIdState(null)
      queryClient.clear()
    })

    let active = true
    ;(async () => {
      try {
        const me = await authService.getMe()
        if (active) {
          setUser(me)
          syncOrganizationContext(me)
        }
      } catch {
        if (active) {
          setUser(null)
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    })()

    return () => {
      active = false
      setUnauthorizedHandler(null)
    }
  }, [queryClient, syncOrganizationContext])

  const login = useCallback(
    async (payload: LoginPayload): Promise<User> => {
      setActiveOrganizationId(null)
      setActiveOrgIdState(null)
      await authService.login(payload)
      const me = await authService.getMe()
      setUser(me)
      syncOrganizationContext(me)
      queryClient.clear()
      return me
    },
    [queryClient, syncOrganizationContext],
  )

  const register = useCallback(
    async (payload: RegisterPayload) => {
      setActiveOrganizationId(null)
      setActiveOrgIdState(null)
      const res = await authService.register(payload)
      try {
        const me = await authService.getMe()
        setUser(me)
        syncOrganizationContext(me)
        queryClient.clear()
        return { user: me, message: res.message }
      } catch {
        return res
      }
    },
    [queryClient, syncOrganizationContext],
  )

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      clearAuthTokens()
      setActiveOrganizationId(null)
      setActiveOrgIdState(null)
      setUser(null)
      queryClient.clear()
    }
  }, [queryClient])

  const setOrganizationId = useCallback(
    (id: string | null) => {
      setActiveOrganizationId(id)
      setActiveOrgIdState(id)
      queryClient.invalidateQueries()
    },
    [queryClient],
  )

  const permissions = useMemo(
    () => resolveEffectivePermissions(user?.role, user?.permissions),
    [user?.role, user?.permissions],
  )

  const organizations = useMemo<OrganizationRef[]>(() => {
    if (!user) return []
    if (Array.isArray(user.organizations) && user.organizations.length > 0) {
      return user.organizations.map((o) => ({ ...o, id: o.id || o._id || '' }))
    }
    if (user.organization) {
      return [{ ...user.organization, id: user.organization.id || user.organization._id || '' }]
    }
    return []
  }, [user])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      permissions,
      isAuthenticated: Boolean(user),
      isLoading,
      activeOrganizationId: activeOrgId,
      organizations,
      setOrganizationId,
      login,
      register,
      logout,
      refreshUser,
      hasPermission: (perm) => checkPermission(permissions, perm),
      hasAnyPermission: (perms) => checkAnyPermission(permissions, perms),
      hasAllPermissions: (perms) => checkAllPermissions(permissions, perms),
    }),
    [
      user,
      permissions,
      isLoading,
      activeOrgId,
      organizations,
      setOrganizationId,
      login,
      register,
      logout,
      refreshUser,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
