import { describe, expect, it } from 'vitest'
import type { Psychologist } from '../types/psychologist'
import { filterPsychologists } from './psychologistFilters'

function makePsychologist(overrides: Partial<Psychologist> = {}): Psychologist {
  return {
    id: 1,
    usuario_id: 10,
    crp: 'CRP-12345',
    area_atuacao: 'Psicologia Clínica',
    telefone: null,
    minibio: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    usuario: {
      id: 10,
      nome: 'Dra. Carla Dias',
      email: 'carla@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'ativo',
    },
    ...overrides,
  }
}

const psychologists: readonly Psychologist[] = [
  makePsychologist(),
  makePsychologist({
    id: 2,
    usuario_id: 11,
    crp: 'CRP-98765',
    area_atuacao: 'Psicologia Escolar',
    usuario: {
      id: 11,
      nome: 'Dr. Bruno Lima',
      email: 'bruno@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'inativo',
    },
  }),
  makePsychologist({
    id: 3,
    usuario_id: 12,
    crp: 'CRP-11111',
    area_atuacao: 'Neuropsicologia',
    usuario: {
      id: 12,
      nome: 'Dra. Ana Souza',
      email: 'ana@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'bloqueado',
    },
  }),
]

function ids(result: readonly Psychologist[]): number[] {
  return result.map((psychologist) => psychologist.id)
}

describe('filterPsychologists', () => {
  it('retorna todos os psicólogos com busca vazia, sem mutar a entrada', () => {
    const result = filterPsychologists(psychologists, '   ')

    expect(ids(result)).toEqual([1, 2, 3])
    expect(result).not.toBe(psychologists)
    expect(psychologists).toHaveLength(3)
  })

  it('busca por nome do usuário vinculado', () => {
    expect(ids(filterPsychologists(psychologists, 'bruno lima'))).toEqual([2])
  })

  it('busca por e-mail do usuário vinculado', () => {
    expect(ids(filterPsychologists(psychologists, 'ANA@psicogestao.COM'))).toEqual([3])
  })

  it('busca por CRP', () => {
    expect(ids(filterPsychologists(psychologists, 'crp-98765'))).toEqual([2])
  })

  it('busca por área de atuação', () => {
    expect(ids(filterPsychologists(psychologists, ' neuropsicologia '))).toEqual([3])
  })

  it('retorna lista vazia quando nada corresponde', () => {
    expect(filterPsychologists(psychologists, 'inexistente')).toEqual([])
  })
})
