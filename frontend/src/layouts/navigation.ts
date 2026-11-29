import {
  Brain,
  ClipboardList,
  LayoutDashboard,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Perfil } from '../features/auth/types/auth'

export interface NavigationItem {
  to: string
  label: string
  icon: LucideIcon
  allowedPerfis: readonly Perfil[]
}

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    to: '/dashboard',
    label: 'Visão geral',
    icon: LayoutDashboard,
    allowedPerfis: ['administrador', 'psicologo', 'atendente'],
  },
  {
    to: '/patients',
    label: 'Pacientes',
    icon: Users,
    allowedPerfis: ['administrador', 'psicologo', 'atendente'],
  },
  {
    to: '/psychologists',
    label: 'Psicólogos',
    icon: Brain,
    allowedPerfis: ['administrador', 'atendente'],
  },
  {
    to: '/users',
    label: 'Usuários',
    icon: UserCog,
    allowedPerfis: ['administrador', 'atendente'],
  },
  {
    to: '/audit',
    label: 'Auditoria',
    icon: ClipboardList,
    allowedPerfis: ['administrador'],
  },
]

export function navigationItemsFor(perfil: Perfil | null): NavigationItem[] {
  if (!perfil) return []
  return NAVIGATION_ITEMS.filter((item) => item.allowedPerfis.includes(perfil))
}

export function pageTitleForPath(pathname: string): string {
  return NAVIGATION_ITEMS.find((item) => pathname.startsWith(item.to))?.label ?? 'Psicogestão'
}
