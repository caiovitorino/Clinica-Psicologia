import { describe, expect, it } from 'vitest'
import { canWriteUsers } from './userPermissions'

describe('canWriteUsers', () => {
  it('permite escrita para administrador', () => {
    expect(canWriteUsers('administrador')).toBe(true)
  })

  it('não permite escrita para atendente', () => {
    expect(canWriteUsers('atendente')).toBe(false)
  })

  it('não permite escrita para psicólogo', () => {
    expect(canWriteUsers('psicologo')).toBe(false)
  })

  it('não permite escrita sem perfil', () => {
    expect(canWriteUsers(null)).toBe(false)
  })
})
