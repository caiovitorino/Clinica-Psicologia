import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { DEFAULT_ROUTE } from '../permissions'
import type { Perfil } from '../types/auth'
import { AuthLoading } from './AuthLoading'

interface RoleGuardProps {
  allowedPerfis: readonly Perfil[]
  children: ReactNode
}

export function RoleGuard({ allowedPerfis, children }: RoleGuardProps) {
  const { user, isLoading } = useAuth()

  if (isLoading) return <AuthLoading />
  if (!user) return <Navigate to="/login" replace />
  if (!allowedPerfis.includes(user.perfil)) return <Navigate to={DEFAULT_ROUTE} replace />

  return <>{children}</>
}
