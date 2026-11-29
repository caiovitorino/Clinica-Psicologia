import { describe, expect, it } from 'vitest'
import type { Perfil } from '../../auth/types/auth'
import { canWritePsychologists } from './psychologistPermissions'

describe('canWritePsychologists', () => {
  it.each<Perfil>(['administrador'])('permite escrita para %s', (perfil) => {
    expect(canWritePsychologists(perfil)).toBe(true)
  })

  it.each<Perfil>(['atendente', 'psicologo'])('nega escrita para %s', (perfil) => {
    expect(canWritePsychologists(perfil)).toBe(false)
  })

  it('nega escrita quando não há perfil autenticado', () => {
    expect(canWritePsychologists(null)).toBe(false)
  })
})
