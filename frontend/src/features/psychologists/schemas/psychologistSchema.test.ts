import { describe, expect, it } from 'vitest'
import {
  PSYCHOLOGIST_AREA_MAX_MESSAGE,
  PSYCHOLOGIST_AREA_MIN_MESSAGE,
  PSYCHOLOGIST_CRP_MAX_MESSAGE,
  PSYCHOLOGIST_CRP_REQUIRED_MESSAGE,
  PSYCHOLOGIST_USER_ID_INTEGER_MESSAGE,
  PSYCHOLOGIST_USER_ID_POSITIVE_MESSAGE,
  psychologistCreateSchema,
  psychologistSchema,
} from './psychologistSchema'

const validCreateInput = {
  usuario_id: 2,
  crp: '03/00001',
  area_atuacao: 'Psicologia Clínica',
}

function issueMessages(input: unknown): string[] {
  const result = psychologistCreateSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('psychologistCreateSchema', () => {
  it('aceita um payload válido', () => {
    expect(psychologistCreateSchema.parse(validCreateInput)).toEqual(validCreateInput)
  })

  it('faz trim de CRP e área de atuação', () => {
    const parsed = psychologistCreateSchema.parse({
      usuario_id: '2',
      crp: '  CRP-12345  ',
      area_atuacao: '  Psicologia Organizacional  ',
    })

    expect(parsed).toEqual({
      usuario_id: 2,
      crp: 'CRP-12345',
      area_atuacao: 'Psicologia Organizacional',
    })
  })

  it('rejeita CRP vazio após trim', () => {
    expect(issueMessages({ ...validCreateInput, crp: '   ' })).toContain(
      PSYCHOLOGIST_CRP_REQUIRED_MESSAGE,
    )
  })

  it('rejeita CRP acima de 20 caracteres', () => {
    expect(issueMessages({ ...validCreateInput, crp: 'C'.repeat(21) })).toContain(
      PSYCHOLOGIST_CRP_MAX_MESSAGE,
    )
  })

  it('rejeita área de atuação abaixo de 2 caracteres', () => {
    expect(issueMessages({ ...validCreateInput, area_atuacao: 'A' })).toContain(
      PSYCHOLOGIST_AREA_MIN_MESSAGE,
    )
  })

  it('rejeita área de atuação acima de 100 caracteres', () => {
    expect(issueMessages({ ...validCreateInput, area_atuacao: 'A'.repeat(101) })).toContain(
      PSYCHOLOGIST_AREA_MAX_MESSAGE,
    )
  })

  it.each([
    [0, PSYCHOLOGIST_USER_ID_POSITIVE_MESSAGE],
    [-1, PSYCHOLOGIST_USER_ID_POSITIVE_MESSAGE],
    [1.5, PSYCHOLOGIST_USER_ID_INTEGER_MESSAGE],
    ['abc', PSYCHOLOGIST_USER_ID_INTEGER_MESSAGE],
  ])('rejeita usuario_id inválido: %s', (usuario_id, message) => {
    expect(issueMessages({ ...validCreateInput, usuario_id })).toContain(message)
  })

  it('não aceita campos além de usuario_id, crp e area_atuacao', () => {
    const messages = issueMessages({
      ...validCreateInput,
      telefone: '(71) 99999-0001',
      minibio: 'Bio',
      senha: 'Senha@123',
      perfil_id: 2,
      situacao: 'ativo',
    })

    expect(messages.length).toBeGreaterThan(0)
  })
})

describe('psychologistSchema', () => {
  const validResponse = {
    id: 1,
    usuario_id: 2,
    crp: '03/00001',
    area_atuacao: 'Psicologia Clínica',
    telefone: null,
    minibio: null,
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    usuario: {
      id: 2,
      nome: 'Ana Souza',
      email: 'ana@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'ativo',
    },
  }

  it('valida a resposta com campos anuláveis', () => {
    expect(psychologistSchema.parse(validResponse)).toEqual(validResponse)
  })

  it('rejeita perfil fora do catálogo de autenticação', () => {
    const result = psychologistSchema.safeParse({
      ...validResponse,
      usuario: { ...validResponse.usuario, perfil: 'admin' },
    })

    expect(result.success).toBe(false)
  })
})
