import { describe, expect, it } from 'vitest'
import { PSYCHOLOGIST_SITUATION_LABELS, psychologistUserOptionLabel } from './psychologistFormatters'

describe('PSYCHOLOGIST_SITUATION_LABELS', () => {
  it('rotula todas as situações', () => {
    expect(PSYCHOLOGIST_SITUATION_LABELS).toEqual({
      ativo: 'Ativo',
      inativo: 'Inativo',
      bloqueado: 'Bloqueado',
    })
  })
})

describe('psychologistUserOptionLabel', () => {
  it.each([
    ['ativo', 'Ativo'],
    ['inativo', 'Inativo'],
    ['bloqueado', 'Bloqueado'],
  ] as const)('inclui nome, e-mail e situação %s', (situacao, label) => {
    const result = psychologistUserOptionLabel({
      nome: 'Dra. Carla Dias',
      email: 'carla@psicogestao.com',
      situacao,
    })

    expect(result).toBe(`Dra. Carla Dias — carla@psicogestao.com (${label})`)
  })
})
