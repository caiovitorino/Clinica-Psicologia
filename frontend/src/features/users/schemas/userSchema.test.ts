import { describe, expect, it } from 'vitest'
import { PERFIS, SITUACOES } from '../../auth/types/auth'
import type { User } from '../types/user'
import {
  USER_NAME_MAX_LENGTH,
  USER_NAME_MIN_LENGTH,
  USER_PASSWORD_MIN_LENGTH,
} from './userFieldRules'
import {
  userCreateSchema,
  userListSchema,
  userSchema,
  userUpdateSchema,
} from './userSchema'

const validUser: User = {
  id: 1,
  nome: 'Administrador Geral',
  email: 'admin@psicogestao.com',
  perfil_id: 1,
  perfil: 'administrador',
  situacao: 'ativo',
  ultimo_login: '2026-11-28T12:00:00.000Z',
  criado_em: '2026-11-28T12:00:00.000Z',
  atualizado_em: '2026-11-28T12:00:00.000Z',
}

function validCreateInput() {
  return {
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil_id: 2,
    senha: 'Senha@123',
  }
}

describe('userSchema', () => {
  it('valida um usuário completo retornado pela API', () => {
    const result = userSchema.safeParse(validUser)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual(validUser)
    }
  })

  it('valida uma lista de usuários', () => {
    const result = userListSchema.safeParse([validUser])

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual([validUser])
    }
    expect(userListSchema.safeParse({}).success).toBe(false)
  })

  it.each([0, -1, 1.5])('rejeita id inválido: %s', (id) => {
    expect(userSchema.safeParse({ ...validUser, id }).success).toBe(false)
  })

  it('rejeita nome abaixo do mínimo no cadastro', () => {
    const nome = 'A'.repeat(USER_NAME_MIN_LENGTH - 1)

    expect(userCreateSchema.safeParse({ ...validCreateInput(), nome }).success).toBe(false)
  })

  it('rejeita nome acima do máximo no cadastro', () => {
    const nome = 'A'.repeat(USER_NAME_MAX_LENGTH + 1)

    expect(userCreateSchema.safeParse({ ...validCreateInput(), nome }).success).toBe(false)
  })

  it('rejeita e-mail inválido no cadastro', () => {
    const result = userCreateSchema.safeParse({
      ...validCreateInput(),
      email: 'ana-invalido',
    })

    expect(result.success).toBe(false)
  })

  it('normaliza nome e e-mail no cadastro e na atualização', () => {
    const createResult = userCreateSchema.safeParse({
      ...validCreateInput(),
      nome: '  Ana Souza  ',
      email: '  ANA@PSICOGESTAO.COM  ',
    })

    expect(createResult.success).toBe(true)
    if (createResult.success) {
      expect(createResult.data).toMatchObject({
        nome: 'Ana Souza',
        email: 'ana@psicogestao.com',
      })
    }

    const updateResult = userUpdateSchema.safeParse({
      nome: '  Bruno Lima  ',
      email: '  BRUNO@EXAMPLE.COM ',
    })

    expect(updateResult.success).toBe(true)
    if (updateResult.success) {
      expect(updateResult.data).toEqual({
        nome: 'Bruno Lima',
        email: 'bruno@example.com',
      })
    }
  })

  it.each([0, -1, 1.5, 'abc'])('rejeita perfil_id inválido: %s', (perfil_id) => {
    expect(userCreateSchema.safeParse({ ...validCreateInput(), perfil_id }).success).toBe(false)
  })

  it('rejeita senha abaixo de 8 caracteres', () => {
    const senha = 'A'.repeat(USER_PASSWORD_MIN_LENGTH - 1)

    expect(userCreateSchema.safeParse({ ...validCreateInput(), senha }).success).toBe(false)
  })

  it('valida cadastro com perfil_id numérico convertido', () => {
    const result = userCreateSchema.safeParse({
      ...validCreateInput(),
      perfil_id: '2',
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({
        nome: 'Ana Souza',
        email: 'ana@psicogestao.com',
        perfil_id: 2,
        senha: 'Senha@123',
      })
      expect(Object.keys(result.data)).toEqual(['nome', 'email', 'perfil_id', 'senha'])
    }
  })

  it('não aceita situacao no cadastro', () => {
    const result = userCreateSchema.safeParse({
      ...validCreateInput(),
      situacao: 'inativo',
    })

    expect(result.success).toBe(false)
  })

  it('valida atualização com apenas um campo', () => {
    const result = userUpdateSchema.safeParse({ situacao: 'bloqueado' })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({ situacao: 'bloqueado' })
    }
  })

  it('valida atualização com vários campos', () => {
    const result = userUpdateSchema.safeParse({
      nome: '  Carla Mendes ',
      email: ' CARLA@EXAMPLE.COM ',
      perfil_id: 3,
      situacao: 'inativo',
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({
        nome: 'Carla Mendes',
        email: 'carla@example.com',
        perfil_id: 3,
        situacao: 'inativo',
      })
    }
  })

  it('rejeita atualização com objeto vazio', () => {
    expect(userUpdateSchema.safeParse({}).success).toBe(false)
  })

  it('rejeita senha na atualização', () => {
    const result = userUpdateSchema.safeParse({
      nome: 'Ana Souza',
      senha: 'Senha@123',
    })

    expect(result.success).toBe(false)
  })

  it.each([...SITUACOES])('aceita a situação válida: %s', (situacao) => {
    expect(userUpdateSchema.safeParse({ situacao }).success).toBe(true)
    expect(userSchema.safeParse({ ...validUser, situacao }).success).toBe(true)
  })

  it.each([...PERFIS])('aceita o perfil válido: %s', (perfil) => {
    expect(userSchema.safeParse({ ...validUser, perfil }).success).toBe(true)
  })

  it('rejeita situação inválida', () => {
    expect(userUpdateSchema.safeParse({ situacao: 'pendente' }).success).toBe(false)
    expect(userSchema.safeParse({ ...validUser, situacao: 'pendente' }).success).toBe(false)
  })

  it('aceita ultimo_login nulo', () => {
    const result = userSchema.safeParse({ ...validUser, ultimo_login: null })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.ultimo_login).toBeNull()
    }
  })

  it.each([
    { label: 'e-mail ausente', value: { ...validUser, email: undefined } },
    { label: 'perfil desconhecido', value: { ...validUser, perfil: 'admin' } },
    { label: 'situação desconhecida', value: { ...validUser, situacao: 'pendente' } },
    { label: 'criado_em numérico', value: { ...validUser, criado_em: 123 } },
    { label: 'ultimo_login ausente', value: { ...validUser, ultimo_login: undefined } },
  ])('rejeita resposta inválida da API: $label', ({ value }) => {
    expect(userSchema.safeParse(value).success).toBe(false)
  })
})
