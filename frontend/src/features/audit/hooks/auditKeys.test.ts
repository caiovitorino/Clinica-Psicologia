import { describe, expect, it } from 'vitest'
import type { AuditFilters } from '../types/audit'
import { auditKeys } from './auditKeys'

describe('auditKeys', () => {
  it('expõe a chave raiz do módulo', () => {
    expect(auditKeys.all).toEqual(['audit'])
  })

  it('monta a chave de listagem com a raiz, o segmento list e os filtros', () => {
    const key = auditKeys.list({ acao: 'LOGIN' })

    expect(key).toHaveLength(3)
    expect(key[0]).toBe('audit')
    expect(key[1]).toBe('list')
    expect(key[2]).toEqual({ acao: 'LOGIN' })
  })

  it('inclui todos os filtros preenchidos na chave', () => {
    const filters: AuditFilters = {
      usuario_id: 3,
      acao: 'LOGIN',
      entidade: 'usuarios',
      de: '2026-11-28T08:30:00',
      ate: '2026-11-28T17:45:00',
      limit: 50,
      offset: 20,
    }

    expect(auditKeys.list(filters)[2]).toEqual(filters)
  })

  it('diferencia filtros distintos', () => {
    expect(auditKeys.list({ acao: 'LOGIN' })).not.toEqual(auditKeys.list({ acao: 'LOGOUT' }))
    expect(auditKeys.list({ entidade: 'usuarios' })).not.toEqual(
      auditKeys.list({ entidade: 'pacientes' }),
    )
    expect(auditKeys.list({ limit: 20 })).not.toEqual(auditKeys.list({ limit: 50 }))
    expect(auditKeys.list({ offset: 0 })).not.toEqual(auditKeys.list({ offset: 20 }))
    expect(auditKeys.list({ de: '2026-11-28' })).not.toEqual(
      auditKeys.list({ de: '2026-11-29' }),
    )
  })

  it('gera a mesma chave para filtros equivalentes após normalização', () => {
    expect(auditKeys.list({ acao: ' LOGIN ' })).toEqual(auditKeys.list({ acao: 'LOGIN' }))
    expect(auditKeys.list({ entidade: ' usuarios ' })).toEqual(
      auditKeys.list({ entidade: 'usuarios' }),
    )
    expect(auditKeys.list({ acao: '' })).toEqual(auditKeys.list({}))
    expect(auditKeys.list({ de: '2026-11-28T08:30' })).toEqual(
      auditKeys.list({ de: '2026-11-28T08:30:00' }),
    )
  })

  it('usa a mesma chave sem filtros e com filtros undefined', () => {
    expect(auditKeys.list()).toEqual(['audit', 'list', {}])
    expect(auditKeys.list(undefined)).toEqual(auditKeys.list())
  })

  it('não inclui dados alheios à consulta na chave', () => {
    const key = auditKeys.list({ acao: 'LOGIN', limit: 20 })
    const serialized = JSON.stringify(key)

    expect(Object.keys(key[2])).toEqual(['acao', 'limit'])
    expect(serialized).not.toContain('token')
    expect(serialized).not.toContain('nome_usuario')
  })

  it('não quebra ao receber filtros inválidos', () => {
    const key = auditKeys.list({ usuario_id: 0, acao: 'A'.repeat(61) } as AuditFilters)

    expect(key[0]).toBe('audit')
    expect(key[1]).toBe('list')
    expect(key[2]).toEqual({ usuario_id: 0, acao: 'A'.repeat(61) })
  })
})
