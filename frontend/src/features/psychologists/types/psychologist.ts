import type { Perfil, Situacao } from '../../auth/types/auth'

/** Dados públicos do usuário vinculado ao registro profissional. */
export interface PsychologistUserView {
  id: number
  nome: string
  email: string
  perfil: Perfil
  situacao: Situacao
}

export interface Psychologist {
  /** Identificador do registro em psicologos. Não é o id do usuário. */
  id: number
  /** Identificador do usuário vinculado em usuarios. */
  usuario_id: number
  crp: string
  area_atuacao: string
  telefone: string | null
  minibio: string | null
  criado_em: string
  atualizado_em: string
  usuario: PsychologistUserView
}

/** Payload aceito por POST /psychologists. Não cria usuário. */
export interface PsychologistCreateInput {
  usuario_id: number
  crp: string
  area_atuacao: string
}
