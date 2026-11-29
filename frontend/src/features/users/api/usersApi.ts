import { apiClient } from '../../../shared/api/client'
import {
  userCreateSchema,
  userListSchema,
  userSchema,
  userUpdateSchema,
  type UserUpdateValues,
} from '../schemas/userSchema'
import type { User, UserCreateInput, UserUpdateInput } from '../types/user'

function assertUserId(id: number): void {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('ID de usuário inválido')
  }
}

function parseUser(data: unknown): User {
  const parsed = userSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('Resposta de usuário inválida', { cause: parsed.error })
  }
  return parsed.data
}

function parseUserList(data: unknown): User[] {
  const parsed = userListSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('Resposta de listagem de usuários inválida', { cause: parsed.error })
  }
  return parsed.data
}

function buildUserUpdateBody(data: UserUpdateValues): UserUpdateInput {
  const body: UserUpdateInput = {}

  if (data.nome !== undefined) body.nome = data.nome
  if (data.email !== undefined) body.email = data.email
  if (data.perfil_id !== undefined) body.perfil_id = data.perfil_id
  if (data.situacao !== undefined) body.situacao = data.situacao

  return body
}

export async function listUsers(): Promise<User[]> {
  const { data } = await apiClient.get<unknown>('/users')
  return parseUserList(data)
}

export async function createUser(input: UserCreateInput): Promise<User> {
  const parsed = userCreateSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error('Dados de usuário inválidos', { cause: parsed.error })
  }

  const body: UserCreateInput = {
    nome: parsed.data.nome,
    email: parsed.data.email,
    perfil_id: parsed.data.perfil_id,
    senha: parsed.data.senha,
  }

  const { data } = await apiClient.post<unknown>('/users', body)
  return parseUser(data)
}

export async function updateUser(id: number, input: UserUpdateInput): Promise<User> {
  assertUserId(id)

  const parsed = userUpdateSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error('Dados de atualização do usuário inválidos', { cause: parsed.error })
  }

  const { data } = await apiClient.patch<unknown>(`/users/${id}`, buildUserUpdateBody(parsed.data))
  return parseUser(data)
}
