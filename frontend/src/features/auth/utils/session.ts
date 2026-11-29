import { z } from 'zod'
import { normalizePerfil } from '../permissions'
import {
  authResponseSchema,
  authSessionSchema,
  SITUACOES,
  type AuthResult,
  type AuthSession,
  type AuthUser,
} from '../types/auth'

export const SESSION_STORAGE_KEY = 'psicogestao.session'

type RawUser = z.infer<typeof authResponseSchema>['usuario']

function toAuthUser(raw: RawUser): AuthUser | null {
  const perfil = normalizePerfil(raw.perfil)
  const situacao = SITUACOES.find((item) => item === raw.situacao)

  if (!perfil || !situacao) return null

  return {
    id: raw.id,
    nome: raw.nome,
    email: raw.email,
    perfil_id: raw.perfil_id,
    perfil,
    situacao,
    ultimo_login: raw.ultimo_login,
    criado_em: raw.criado_em,
    atualizado_em: raw.atualizado_em,
  }
}

export function parseAuthResult(data: unknown): AuthResult | null {
  const parsed = authResponseSchema.safeParse(data)
  if (!parsed.success) return null

  const usuario = toAuthUser(parsed.data.usuario)
  if (!usuario) return null

  return { token: parsed.data.token, tipo: 'Bearer', usuario }
}

export function parseSession(value: unknown): AuthSession | null {
  const parsed = authSessionSchema.safeParse(value)
  if (!parsed.success) return null

  const usuario = toAuthUser(parsed.data.usuario)
  if (!usuario) return null

  return { token: parsed.data.token, usuario }
}

export function readSession(): AuthSession | null {
  if (typeof window === 'undefined') return null

  try {
    const stored = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!stored) return null

    const session = parseSession(JSON.parse(stored) as unknown)
    if (!session) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
      return null
    }

    return session
  } catch {
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
    } catch {
      // Armazenamento indisponível: seguir como usuário não autenticado.
    }
    return null
  }
}

export function saveSession(session: AuthSession): void {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Não é possível persistir; a sessão continua válida em memória.
  }
}

export function clearSession(): void {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Nada a fazer se o armazenamento estiver indisponível.
  }
}
