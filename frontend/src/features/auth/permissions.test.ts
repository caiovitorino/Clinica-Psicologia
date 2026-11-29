import { describe, expect, it } from 'vitest'
import { canAccessPath, normalizePerfil, safeRedirectPath } from './permissions'

describe('permissões de perfil', () => {
  it('normaliza os perfis retornados pela API', () => {
    expect(normalizePerfil('administrador')).toBe('administrador')
    expect(normalizePerfil(' Psicólogo ')).toBe('psicologo')
    expect(normalizePerfil('ATENDENTE')).toBe('atendente')
    expect(normalizePerfil('outro')).toBeNull()
  })

  it('aplica a matriz de rotas por perfil', () => {
    expect(canAccessPath('/audit', 'administrador')).toBe(true)
    expect(canAccessPath('/audit', 'atendente')).toBe(false)
    expect(canAccessPath('/users', 'atendente')).toBe(true)
    expect(canAccessPath('/psychologists', 'psicologo')).toBe(false)
    expect(canAccessPath('/patients', 'psicologo')).toBe(true)
    expect(canAccessPath('/dashboard', null)).toBe(false)
  })

  it('aceita query string ao avaliar a rota', () => {
    expect(canAccessPath('/patients?pagina=1', 'psicologo')).toBe(true)
    expect(canAccessPath('/audit?pagina=1', 'atendente')).toBe(false)
  })

  it('bloqueia redirecionamentos externos e rotas não permitidas', () => {
    expect(safeRedirectPath('https://example.com', 'administrador')).toBe('/dashboard')
    expect(safeRedirectPath('//example.com', 'administrador')).toBe('/dashboard')
    expect(safeRedirectPath('/audit', 'atendente')).toBe('/dashboard')
    expect(safeRedirectPath('/patients', 'psicologo')).toBe('/patients')
  })
})
