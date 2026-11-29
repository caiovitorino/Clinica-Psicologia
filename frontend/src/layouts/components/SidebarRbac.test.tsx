import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser, Perfil } from '../../features/auth/types/auth'
import { Sidebar } from './Sidebar'

const authState = vi.hoisted(() => ({ user: null as AuthUser | null }))

vi.mock('../../features/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    user: authState.user,
    token: 'token-teste',
    isLoading: false,
    isAuthenticated: true,
    isLoggingOut: false,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}))

const perfilId: Record<Perfil, number> = {
  administrador: 1,
  psicologo: 2,
  atendente: 3,
}

function userFor(perfil: Perfil): AuthUser {
  return {
    id: perfilId[perfil],
    nome: `Usuario ${perfil}`,
    email: `${perfil}@psicogestao.com`,
    perfil_id: perfilId[perfil],
    perfil,
    situacao: 'ativo',
    ultimo_login: null,
    criado_em: '2026-11-29T00:00:00.000Z',
    atualizado_em: '2026-11-29T00:00:00.000Z',
  }
}

function renderSidebar() {
  return render(
    <MemoryRouter>
      <Sidebar isOpen={false} onClose={vi.fn()} />
    </MemoryRouter>,
  )
}

describe('Sidebar RBAC', () => {
  beforeEach(() => {
    authState.user = null
  })

  it('mostra todos os itens para administrador', () => {
    authState.user = userFor('administrador')
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Visão geral' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pacientes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Psicólogos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Usuários' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Auditoria' })).toBeInTheDocument()
  })

  it('oculta auditoria para atendente', () => {
    authState.user = userFor('atendente')
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Usuários' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Auditoria' })).not.toBeInTheDocument()
  })

  it('mostra apenas visão geral e pacientes para psicólogo', () => {
    authState.user = userFor('psicologo')
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Visão geral' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pacientes' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Psicólogos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuários' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Auditoria' })).not.toBeInTheDocument()
  })
})
