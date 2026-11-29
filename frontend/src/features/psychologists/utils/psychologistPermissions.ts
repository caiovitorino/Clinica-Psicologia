import type { Perfil } from '../../auth/types/auth'

export function canWritePsychologists(perfil: Perfil | null): boolean {
  return perfil === 'administrador'
}
