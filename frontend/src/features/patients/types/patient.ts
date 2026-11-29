export const PATIENT_SITUACOES = ['ativo', 'inativo'] as const
export type PatientSituacao = (typeof PATIENT_SITUACOES)[number]

export interface Patient {
  id: number
  nome: string
  email: string | null
  telefone: string | null
  data_nascimento: string
  contato_emergencia: string | null
  observacoes_administrativas: string | null
  situacao: PatientSituacao
  criado_em: string
  atualizado_em: string
}

export interface PatientCreateInput {
  nome: string
  email?: string | null
  telefone?: string | null
  data_nascimento: string
  contato_emergencia?: string | null
  observacoes_administrativas?: string | null
}

export interface PatientUpdateInput {
  nome?: string
  email?: string | null
  telefone?: string | null
  data_nascimento?: string
  contato_emergencia?: string | null
  observacoes_administrativas?: string | null
  situacao?: PatientSituacao
}
