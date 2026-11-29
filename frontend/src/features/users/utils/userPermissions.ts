import type { Perfil } from '../../auth/types/auth'

export function canWriteUsers(perfil: Perfil | null): boolean {
  return perfil === 'administrador'
}
