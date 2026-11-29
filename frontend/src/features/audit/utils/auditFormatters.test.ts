import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  AUDIT_EMPTY_VALUE,
  AUDIT_UNIDENTIFIED_USER,
  formatAuditDateTime,
  formatAuditNullableValue,
  formatAuditUser,
} from './auditFormatters'

describe('formatAuditDateTime', () => {
  const timezoneOriginal = process.env.TZ

  beforeEach(() => {
    process.env.TZ = 'America/Sao_Paulo'
  })

  afterEach(() => {
    if (timezoneOriginal === undefined) delete process.env.TZ
    else process.env.TZ = timezoneOriginal
  })

  it('formata timestamp ISO preservando o relógio UTC, independente do fuso do navegador', () => {
    expect(formatAuditDateTime('2026-11-29T23:30:00.000Z')).toBe('29/11/2026 23:30')
  })

  it('não desloca para o dia anterior quando UTC já é o dia seguinte no fuso local', () => {
    expect(formatAuditDateTime('2026-12-01T01:05:00.000Z')).toBe('01/12/2026 01:05')
  })

  it('preenche dia, mês, hora e minutos com zeros à esquerda', () => {
    expect(formatAuditDateTime('2026-01-02T03:04:00.000Z')).toBe('02/01/2026 03:04')
  })

  it('retorna o valor original quando a data é inválida', () => {
    expect(formatAuditDateTime('data-invalida')).toBe('data-invalida')
  })
})

describe('fallbacks de auditoria', () => {
  it('identifica usuário nulo', () => {
    expect(formatAuditUser(null)).toBe(AUDIT_UNIDENTIFIED_USER)
    expect(formatAuditUser(12)).toBe('12')
  })

  it('exibe travessão para valores nulos e preserva valores preenchidos', () => {
    expect(formatAuditNullableValue(null)).toBe(AUDIT_EMPTY_VALUE)
    expect(formatAuditNullableValue('usuarios')).toBe('usuarios')
    expect(formatAuditNullableValue(42)).toBe('42')
  })
})
