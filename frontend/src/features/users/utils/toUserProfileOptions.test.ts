import { describe, expect, it } from 'vitest'
import { PROFILE_LABELS } from '../../auth/permissions'
import type { ProfileCatalogItem } from '../schemas/profileSchema'
import { toUserProfileOptions } from './toUserProfileOptions'

const catalogo: ProfileCatalogItem[] = [
  { id: 27, nome: 'psicologo', descricao: 'Acessa o próprio painel.' },
  { id: 11, nome: 'administrador', descricao: null },
  { id: 53, nome: 'atendente', descricao: 'Realiza cadastros e consultas.' },
]

describe('toUserProfileOptions', () => {
  it('usa o id do backend como value', () => {
    const options = toUserProfileOptions(catalogo)

    expect(options.map((option) => option.value)).toEqual([27, 11, 53])
  })

  it('usa PROFILE_LABELS como label', () => {
    const options = toUserProfileOptions(catalogo)

    expect(options[0].label).toBe(PROFILE_LABELS.psicologo)
    expect(options[1].label).toBe(PROFILE_LABELS.administrador)
    expect(options[2].label).toBe(PROFILE_LABELS.atendente)
  })

  it('preserva a ordem recebida do backend', () => {
    const options = toUserProfileOptions(catalogo)

    expect(options).toEqual([
      { value: 27, label: 'Psicólogo' },
      { value: 11, label: 'Administrador' },
      { value: 53, label: 'Atendente' },
    ])
  })

  it('retorna lista vazia para catálogo vazio', () => {
    expect(toUserProfileOptions([])).toEqual([])
  })

  it('não depende de índices nem de ids fixos', () => {
    const options = toUserProfileOptions([
      { id: 91, nome: 'atendente', descricao: null },
      { id: 3, nome: 'administrador', descricao: null },
    ])

    expect(options).toEqual([
      { value: 91, label: PROFILE_LABELS.atendente },
      { value: 3, label: PROFILE_LABELS.administrador },
    ])
  })
})
