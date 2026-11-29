import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { formatUserDateTime, formatUserLastLogin, USER_SITUATION_LABELS } from './userFormatters'

describe('formatUserDateTime', () => {
  const timezoneOriginal = process.env.TZ

  beforeEach(() => {
    process.env.TZ = 'America/Sao_Paulo'
  })

  afterEach(() => {
    if (timezoneOriginal === undefined) delete process.env.TZ
    else process.env.TZ = timezoneOriginal
  })

  it('formata timestamp ISO em UTC sem deslocamento para o fuso local', () => {
    expect(formatUserDateTime('2026-11-29T23:30:00.000Z')).toBe('29/11/2026 23:30')
  })

  it('não desloca para o dia anterior quando UTC já é o dia seguinte no fuso local', () => {
    expect(formatUserDateTime('2026-12-01T01:05:00.000Z')).toBe('01/12/2026 01:05')
  })

  it('retorna o valor original quando a data é inválida', () => {
    expect(formatUserDateTime('data-invalida')).toBe('data-invalida')
  })
})

describe('formatUserLastLogin', () => {
  it('exibe travessão quando o último login é nulo', () => {
    expect(formatUserLastLogin(null)).toBe('—')
  })

  it('formata o último login válido', () => {
    expect(formatUserLastLogin('2026-11-28T12:34:00.000Z')).toBe('28/11/2026 12:34')
  })

  it('retorna o valor original quando o último login é inválido', () => {
    expect(formatUserLastLogin('invalido')).toBe('invalido')
  })
})

describe('USER_SITUATION_LABELS', () => {
  it('contém rótulos para todas as situações válidas', () => {
    expect(USER_SITUATION_LABELS).toEqual({
      ativo: 'Ativo',
      inativo: 'Inativo',
      bloqueado: 'Bloqueado',
    })
  })
})
