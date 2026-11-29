import { describe, expect, it } from 'vitest'
import type { AuditLog } from '../types/audit'
import { auditFiltersSchema, auditListSchema, auditSchema } from './auditSchema'

const validAuditLog: AuditLog = {
  id: 7,
  usuario_id: 1,
  acao: 'LOGIN',
  entidade: 'usuarios',
  entidade_id: 1,
  detalhes: { resultado: 'sucesso' },
  ip_origem: '127.0.0.1',
  criado_em: '2026-11-28T12:00:00.000Z',
}

describe('auditSchema', () => {
  it('valida um registro completo retornado pela API', () => {
    const result = auditSchema.safeParse(validAuditLog)

    expect(result.success).toBe(true)
    if (result.success) expect(result.data).toEqual(validAuditLog)
  })

  it('aceita usuario_id nulo', () => {
    const result = auditSchema.safeParse({ ...validAuditLog, usuario_id: null })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data.usuario_id).toBeNull()
  })

  it('aceita entidade e entidade_id nulos', () => {
    const result = auditSchema.safeParse({
      ...validAuditLog,
      entidade: null,
      entidade_id: null,
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.entidade).toBeNull()
      expect(result.data.entidade_id).toBeNull()
    }
  })

  it('aceita ip_origem nulo', () => {
    const result = auditSchema.safeParse({ ...validAuditLog, ip_origem: null })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data.ip_origem).toBeNull()
  })

  it('aceita detalhes vazio', () => {
    const result = auditSchema.safeParse({ ...validAuditLog, detalhes: {} })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data.detalhes).toEqual({})
  })

  it('aceita detalhes com objetos e arrays aninhados', () => {
    const detalhes = {
      campos: ['nome', 'situacao'],
      antes: { nome: 'Ana', perfil: { id: 2, ativo: true } },
      depois: { nome: 'Ana Souza', tags: ['clinica', null] },
      vazio: null,
    }

    const result = auditSchema.safeParse({ ...validAuditLog, detalhes })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data.detalhes).toEqual(detalhes)
  })

  it.each([0, -1, 1.5, '1'])('rejeita id inválido: %s', (id) => {
    expect(auditSchema.safeParse({ ...validAuditLog, id }).success).toBe(false)
  })

  it.each([0, -1, 1.5, '2'])('rejeita usuario_id inválido: %s', (usuario_id) => {
    expect(auditSchema.safeParse({ ...validAuditLog, usuario_id }).success).toBe(false)
  })

  it.each([0, -1, 1.5, '3'])('rejeita entidade_id inválido: %s', (entidade_id) => {
    expect(auditSchema.safeParse({ ...validAuditLog, entidade_id }).success).toBe(false)
  })

  it.each(['28/11/2026', '2026/11/28', '2026-11-28T10:00:00'])(
    'rejeita criado_em inválido: %s',
    (criado_em) => {
      expect(auditSchema.safeParse({ ...validAuditLog, criado_em }).success).toBe(false)
    },
  )

  it.each(['id', 'usuario_id', 'acao', 'entidade', 'entidade_id', 'detalhes', 'ip_origem', 'criado_em'] as const)(
    'rejeita campo obrigatório ausente: %s',
    (field) => {
      const record: Record<string, unknown> = { ...validAuditLog }
      delete record[field]

      expect(auditSchema.safeParse(record).success).toBe(false)
    },
  )

  it('rejeita propriedade inesperada na resposta', () => {
    const result = auditSchema.safeParse({ ...validAuditLog, nome_usuario: 'Ana Souza' })

    expect(result.success).toBe(false)
  })

  it.each([[], '{}', null, undefined])('rejeita detalhes que não são objeto: %s', (detalhes) => {
    expect(auditSchema.safeParse({ ...validAuditLog, detalhes }).success).toBe(false)
  })

  it('valida uma lista de registros', () => {
    const result = auditListSchema.safeParse([validAuditLog])

    expect(result.success).toBe(true)
    if (result.success) expect(result.data).toEqual([validAuditLog])
  })

  it('rejeita lista vazia como objeto e lista com registro inválido', () => {
    expect(auditListSchema.safeParse({}).success).toBe(false)
    expect(auditListSchema.safeParse([validAuditLog, { ...validAuditLog, id: 0 }]).success).toBe(
      false,
    )
  })
})

describe('auditFiltersSchema', () => {
  it('normaliza filtros preenchidos para o formato aceito pelo backend', () => {
    const result = auditFiltersSchema.safeParse({
      usuario_id: 3,
      acao: '  LOGIN  ',
      entidade: ' usuarios ',
      de: '2026-11-28T08:30',
      ate: '2026-11-28 17:45',
      limit: 50,
      offset: 20,
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({
        usuario_id: 3,
        acao: 'LOGIN',
        entidade: 'usuarios',
        de: '2026-11-28T08:30:00',
        ate: '2026-11-28 17:45:00',
        limit: 50,
        offset: 20,
      })
    }
  })

  it('preserva datas com segundos e datas sem horário', () => {
    const result = auditFiltersSchema.safeParse({
      de: '2026-11-28T08:30:12',
      ate: '2026-11-29',
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({
        de: '2026-11-28T08:30:12',
        ate: '2026-11-29',
      })
    }
  })

  it('omite filtros vazios ou indefinidos', () => {
    const result = auditFiltersSchema.safeParse({
      acao: '   ',
      entidade: '',
      de: undefined,
      ate: undefined,
      limit: undefined,
      offset: undefined,
      usuario_id: undefined,
    })

    expect(result.success).toBe(true)
    if (result.success) expect(result.data).toEqual({})
  })

  it.each([0, -1, 1.5])('rejeita usuario_id inválido: %s', (usuario_id) => {
    expect(auditFiltersSchema.safeParse({ usuario_id }).success).toBe(false)
  })

  it.each([0, -1, 101, 1.5])('rejeita limit inválido: %s', (limit) => {
    expect(auditFiltersSchema.safeParse({ limit }).success).toBe(false)
  })

  it.each([-1, 1.5])('rejeita offset inválido: %s', (offset) => {
    expect(auditFiltersSchema.safeParse({ offset }).success).toBe(false)
  })

  it('rejeita acao e entidade acima de 60 caracteres', () => {
    const longValue = 'A'.repeat(61)

    expect(auditFiltersSchema.safeParse({ acao: longValue }).success).toBe(false)
    expect(auditFiltersSchema.safeParse({ entidade: longValue }).success).toBe(false)
  })

  it('aceita acao e entidade com exatamente 60 caracteres', () => {
    const value = 'A'.repeat(60)

    expect(auditFiltersSchema.safeParse({ acao: value }).success).toBe(true)
    expect(auditFiltersSchema.safeParse({ entidade: value }).success).toBe(true)
  })

  it.each(['28/11/2026', '2026-11-28T10:00:00Z', '2026/11/28'])(
    'rejeita data de filtro inválida: %s',
    (de) => {
      expect(auditFiltersSchema.safeParse({ de }).success).toBe(false)
      expect(auditFiltersSchema.safeParse({ ate: de }).success).toBe(false)
    },
  )

  it('rejeita filtro não aceito pelo backend', () => {
    expect(auditFiltersSchema.safeParse({ nome_usuario: 'Ana' }).success).toBe(false)
  })
})
