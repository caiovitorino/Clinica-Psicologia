import type { Situacao } from '../../auth/types/auth'

export const PSYCHOLOGIST_SITUATION_LABELS: Record<Situacao, string> = {
  ativo: 'Ativo',
  inativo: 'Inativo',
  bloqueado: 'Bloqueado',
}

interface UserOptionSource {
  nome: string
  email: string
  situacao: Situacao
}

export function psychologistUserOptionLabel(user: UserOptionSource): string {
  return `${user.nome} — ${user.email} (${PSYCHOLOGIST_SITUATION_LABELS[user.situacao]})`
}
