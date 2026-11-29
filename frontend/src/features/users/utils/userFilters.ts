import { PROFILE_LABELS } from '../../auth/permissions'
import { PERFIS, SITUACOES } from '../../auth/types/auth'
import type { User, UserProfile, UserSituation } from '../types/user'
import { USER_SITUATION_LABELS } from './userFormatters'

export type UserProfileFilter = 'todos' | UserProfile
export type UserSituationFilter = 'todos' | UserSituation

export const USER_PROFILE_FILTERS: ReadonlyArray<{
  value: UserProfileFilter
  label: string
}> = [
  { value: 'todos', label: 'Todos' },
  ...PERFIS.map((perfil) => ({ value: perfil, label: PROFILE_LABELS[perfil] })),
]

export const USER_SITUATION_FILTERS: ReadonlyArray<{
  value: UserSituationFilter
  label: string
}> = [
  { value: 'todos', label: 'Todos' },
  ...SITUACOES.map((situacao) => ({
    value: situacao,
    label: USER_SITUATION_LABELS[situacao],
  })),
]

function normalizeSearch(value: string): string {
  return value.trim().toLowerCase()
}

function searchableText(user: User): string {
  return [user.nome, user.email].join(' ').toLowerCase()
}

export function filterUsers(
  users: readonly User[],
  search: string,
  profile: UserProfileFilter,
  situation: UserSituationFilter
): User[] {
  const term = normalizeSearch(search)

  return users.filter((user) => {
    if (profile !== 'todos' && user.perfil !== profile) return false
    if (situation !== 'todos' && user.situacao !== situation) return false
    if (!term) return true
    return searchableText(user).includes(term)
  })
}
