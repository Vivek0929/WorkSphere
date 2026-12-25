import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

interface PermissionGuardProps {
  permission?: string
  anyOf?: string[]
  allOf?: string[]
  fallback?: React.ReactNode
  redirectToUnauthorized?: boolean
  children: React.ReactNode
}

export function PermissionGuard({
  permission,
  anyOf,
  allOf,
  fallback = null,
  redirectToUnauthorized = false,
  children,
}: PermissionGuardProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = useAuth()

  let allowed = true
  if (permission) allowed = allowed && hasPermission(permission)
  if (anyOf && anyOf.length > 0) allowed = allowed && hasAnyPermission(anyOf)
  if (allOf && allOf.length > 0) allowed = allowed && hasAllPermissions(allOf)

  if (!allowed) {
    if (redirectToUnauthorized) {
      return <Navigate to="/unauthorized" replace />
    }
    return <>{fallback}</>
  }

  return <>{children}</>
}
