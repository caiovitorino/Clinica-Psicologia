import { describe, expect, it } from 'vitest'
import { PERFIS } from '../../auth/types/auth'
import { profileListSchema, profileSchema } from './profileSchema'

const validProfile = {
  id: 1,
  nome: 'administrador',
  descricao: 'Gerencia usuários e consulta logs.',
} as const

describe('profileSchema', () => {
  it.each([...PERFIS])('aceita o perfil válido: %s', (nome) => {
    const result = profileSchema.safeParse({ ...validProfile, nome })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.nome).toBe(nome)
    }
  })

  it('rejeita nome desconhecido', () => {
    expect(profileSchema.safeParse({ ...validProfile, nome: 'desconhecido' }).success).toBe(false)
  })

  it.each([0, -1, 1.5])('rejeita id inválido: %s', (id) => {
    expect(profileSchema.safeParse({ ...validProfile, id }).success).toBe(false)
  })

  it('aceita descrição em string', () => {
    const result = profileSchema.safeParse(validProfile)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.descricao).toBe(validProfile.descricao)
    }
  })

  it('aceita descrição nula', () => {
    const result = profileSchema.safeParse({ ...validProfile, descricao: null })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.descricao).toBeNull()
    }
  })

  it('rejeita descrição ausente', () => {
    expect(profileSchema.safeParse({ id: 1, nome: 'administrador' }).success).toBe(false)
  })

  it('rejeita descrição inválida', () => {
    expect(profileSchema.safeParse({ ...validProfile, descricao: 123 }).success).toBe(false)
  })
})

describe('profileListSchema', () => {
  it('valida lista vazia', () => {
    const result = profileListSchema.safeParse([])

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual([])
    }
  })

  it('valida lista de perfis', () => {
    const lista = [
      validProfile,
      { id: 2, nome: 'psicologo', descricao: null },
      { id: 3, nome: 'atendente', descricao: 'Realiza cadastros.' },
    ]

    const result = profileListSchema.safeParse(lista)

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual(lista)
    }
  })

  it('rejeita resposta que não é lista', () => {
    expect(profileListSchema.safeParse({}).success).toBe(false)
  })

  it('rejeita lista com nome desconhecido', () => {
    expect(
      profileListSchema.safeParse([{ ...validProfile, nome: 'gerente' }]).success,
    ).toBe(false)
  })
})
