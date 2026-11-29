import { z } from 'zod'

export const PERFIS = ['administrador', 'psicologo', 'atendente'] as const
export type Perfil = (typeof PERFIS)[number]

export const SITUACOES = ['ativo', 'inativo', 'bloqueado'] as const
export type Situacao = (typeof SITUACOES)[number]

export interface AuthUser {
  id: number
  nome: string
  email: string
  perfil_id: number
  perfil: Perfil
  situacao: Situacao
  ultimo_login: string | null
  criado_em: string
  atualizado_em: string
}

export interface AuthResult {
  token: string
  tipo: 'Bearer'
  usuario: AuthUser
}

export interface AuthSession {
  token: string
  usuario: AuthUser
}

export interface LoginCredentials {
  email: string
  senha: string
}

const isoDate = z.string().min(1)

const rawUserSchema = z.object({
  id: z.number().int().positive(),
  nome: z.string().min(1),
  email: z.string().min(1),
  perfil_id: z.number().int().positive(),
  perfil: z.string().min(1),
  situacao: z.string().min(1),
  ultimo_login: z.string().nullable(),
  criado_em: isoDate,
  atualizado_em: isoDate,
})

export const authResponseSchema = z.object({
  token: z.string().min(1),
  usuario: rawUserSchema,
})

export const authSessionSchema = authResponseSchema
