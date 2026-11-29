import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { safeRedirectPath } from '../permissions'
import { AuthLoading } from './AuthLoading'

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (isLoading) return <AuthLoading />

  if (isAuthenticated && user) {
    const state = location.state as { from?: unknown } | null
    return <Navigate to={safeRedirectPath(state?.from, user.perfil)} replace />
  }

  return <>{children}</>
}
