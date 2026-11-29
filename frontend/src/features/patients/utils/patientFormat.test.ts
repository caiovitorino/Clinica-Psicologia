import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Patient } from '../types/patient'
import { changedPatientFields, formatPatientDate, formatPatientDateTime } from './patientFormat'

function makePatient(): Patient {
  return {
    id: 7,
    nome: 'Marina Costa',
    email: 'marina@exemplo.com',
    telefone: '(71) 99999-1234',
    data_nascimento: '1992-06-15T00:00:00.000Z',
    contato_emergencia: 'Rui Costa',
    observacoes_administrativas: 'Convênio particular',
    situacao: 'ativo',
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
  }
}

describe('formatPatientDate', () => {
  it('formata data ISO sem deslocamento de timezone', () => {
    expect(formatPatientDate('1990-04-12T00:00:00.000Z')).toBe('12/04/1990')
  })
})

describe('formatPatientDateTime', () => {
  const timezoneOriginal = process.env.TZ

  beforeEach(() => {
    process.env.TZ = 'America/Sao_Paulo'
  })

  afterEach(() => {
    if (timezoneOriginal === undefined) delete process.env.TZ
    else process.env.TZ = timezoneOriginal
  })

  it('formata timestamp ISO em UTC sem deslocamento para o fuso local', () => {
    expect(formatPatientDateTime('2026-11-29T23:30:00.000Z')).toBe('29/11/2026 23:30')
  })

  it('não desloca para o dia anterior quando UTC já é o dia seguinte no fuso local', () => {
    expect(formatPatientDateTime('2026-12-01T01:05:00.000Z')).toBe('01/12/2026 01:05')
  })
})

describe('changedPatientFields', () => {
  it('retorna somente os campos modificados', () => {
    const original = makePatient()

    expect(
      changedPatientFields(original, {
        nome: 'Marina Costa',
        email: 'marina@exemplo.com',
        telefone: '(71) 88888-4321',
        data_nascimento: '1992-06-15',
        contato_emergencia: 'Rui Costa',
        observacoes_administrativas: 'Convênio particular',
      }),
    ).toEqual({ telefone: '(71) 88888-4321' })
  })

  it('normaliza campo opcional vazio para null quando removido', () => {
    expect(changedPatientFields(makePatient(), { email: '' })).toEqual({ email: null })
  })
})
