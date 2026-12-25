import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import type { UserRole } from '@/constants/roles'

interface RoleGuardProps {
  roles: Array<UserRole | string>
  fallback?: React.ReactNode
  redirectToUnauthorized?: boolean
  children: React.ReactNode
}

export function RoleGuard({
  roles,
  fallback = null,
  redirectToUnauthorized = false,
  children,
}: RoleGuardProps) {
  const { user } = useAuth()
  const allowed = Boolean(user && roles.includes(user.role))

  if (!allowed) {
    if (redirectToUnauthorized) {
      return <Navigate to="/unauthorized" replace />
    }
    return <>{fallback}</>
  }

  return <>{children}</>
}
