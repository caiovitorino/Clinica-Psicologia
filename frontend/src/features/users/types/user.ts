import type { Perfil, Situacao } from '../../auth/types/auth'

export type UserProfile = Perfil
export type UserSituation = Situacao

export interface User {
  id: number
  nome: string
  email: string
  perfil_id: number
  perfil: UserProfile
  situacao: UserSituation
  ultimo_login: string | null
  criado_em: string
  atualizado_em: string
}

export interface UserCreateInput {
  nome: string
  email: string
  perfil_id: number
  senha: string
}

export interface UserUpdateInput {
  nome?: string
  email?: string
  perfil_id?: number
  situacao?: UserSituation
}
