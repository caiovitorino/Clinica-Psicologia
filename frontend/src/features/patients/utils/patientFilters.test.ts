import { describe, expect, it } from 'vitest'
import type { Patient } from '../types/patient'
import { filterPatients } from './patientFilters'

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 1,
    nome: 'Marcos Alves',
    email: 'marcos@exemplo.com',
    telefone: '(71) 99999-0001',
    data_nascimento: '1990-04-12T00:00:00.000Z',
    contato_emergencia: null,
    observacoes_administrativas: null,
    situacao: 'ativo',
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    ...overrides,
  }
}

describe('filterPatients', () => {
  const patients = [
    makePatient(),
    makePatient({
      id: 2,
      nome: 'Clara Lima',
      email: null,
      telefone: null,
      situacao: 'inativo',
    }),
    makePatient({
      id: 3,
      nome: 'Joana Prado',
      email: 'joana@outro@example.com',
      telefone: '(71) 88888-0002',
      data_nascimento: '1988-01-02T00:00:00.000Z',
    }),
  ]

  it('retorna todos os pacientes sem busca e com filtro Todos', () => {
    expect(filterPatients(patients, '', 'todos')).toHaveLength(3)
    expect(filterPatients(patients, '   ', 'todos')).toHaveLength(3)
  })

  it('busca por nome ignorando maiúsculas, minúsculas e espaços nas bordas', () => {
    const result = filterPatients(patients, '  CLARA  ', 'todos')
    expect(result.map((patient) => patient.id)).toEqual([2])
  })

  it('busca por e-mail e telefone', () => {
    expect(filterPatients(patients, 'JOANA@OUTRO', 'todos').map((patient) => patient.id)).toEqual([3])
    expect(filterPatients(patients, '99999-0001', 'todos').map((patient) => patient.id)).toEqual([1])
  })

  it('combina busca e situação', () => {
    expect(filterPatients(patients, 'clara', 'ativo')).toEqual([])
    expect(filterPatients(patients, 'clara', 'inativo').map((patient) => patient.id)).toEqual([2])
  })

  it('filtra por situação sem quebrar quando e-mail e telefone são nulos', () => {
    const result = filterPatients(patients, '', 'inativo')
    expect(result).toHaveLength(1)
    expect(result[0].nome).toBe('Clara Lima')
  })
})
