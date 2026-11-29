import type { Perfil } from './types/auth'

export const PROFILE_LABELS: Record<Perfil, string> = {
  administrador: 'Administrador',
  psicologo: 'Psicólogo',
  atendente: 'Atendente',
}

export const DEFAULT_ROUTE = '/dashboard'

export const ROUTE_ACCESS: Readonly<Record<string, readonly Perfil[]>> = {
  '/dashboard': ['administrador', 'psicologo', 'atendente'],
  '/patients': ['administrador', 'psicologo', 'atendente'],
  '/psychologists': ['administrador', 'atendente'],
  '/users': ['administrador', 'atendente'],
  '/audit': ['administrador'],
}

export function normalizePerfil(value: unknown): Perfil | null {
  if (typeof value !== 'string') return null

  const normalized = value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  if (normalized === 'administrador') return 'administrador'
  if (normalized === 'psicologo') return 'psicologo'
  if (normalized === 'atendente') return 'atendente'
  return null
}

function pathnameOnly(pathname: string): string {
  return pathname.split('?')[0].split('#')[0]
}

export function accessListForRoute(pathname: string): readonly Perfil[] | null {
  const target = pathnameOnly(pathname)
  const entry = Object.entries(ROUTE_ACCESS).find(
    ([route]) => target === route || target.startsWith(`${route}/`),
  )
  return entry?.[1] ?? null
}

export function canAccessPath(pathname: string, perfil: Perfil | null): boolean {
  if (!perfil) return false

  const allowed = accessListForRoute(pathname)
  return allowed ? allowed.includes(perfil) : true
}

export function safeRedirectPath(pathname: unknown, perfil: Perfil | null): string {
  if (typeof pathname !== 'string' || !pathname.startsWith('/') || pathname.startsWith('//')) {
    return DEFAULT_ROUTE
  }

  return canAccessPath(pathname, perfil) ? pathname : DEFAULT_ROUTE
}
