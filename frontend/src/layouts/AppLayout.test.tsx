import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppLayout } from './AppLayout'

const authMock = vi.hoisted(() => ({ logout: vi.fn() }))

vi.mock('../features/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      nome: 'Administrador Geral',
      email: 'admin@psicogestao.com',
      perfil_id: 1,
      perfil: 'administrador',
      situacao: 'ativo',
      ultimo_login: null,
      criado_em: '2026-11-29T00:00:00.000Z',
      atualizado_em: '2026-11-29T00:00:00.000Z',
    },
    token: 'token-teste',
    isLoading: false,
    isAuthenticated: true,
    isLoggingOut: false,
    login: vi.fn(),
    logout: authMock.logout,
  }),
}))

function renderLayout(initialEntries: string[] = ['/dashboard']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route
          path="/dashboard"
          element={
            <AppLayout>
              <p>Conteúdo da visão geral</p>
            </AppLayout>
          }
        />
        <Route
          path="/patients"
          element={
            <AppLayout>
              <p>Conteúdo de pacientes</p>
            </AppLayout>
          }
        />
        <Route
          path="/psychologists"
          element={
            <AppLayout>
              <p>Conteúdo de psicólogos</p>
            </AppLayout>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('AppLayout', () => {
  it('renderiza a navegação principal e o título da rota', () => {
    renderLayout()

    expect(screen.getByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Visão geral' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Pacientes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Psicólogos' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Usuários' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Auditoria' })).toBeInTheDocument()
  })

  it('navega entre rotas e atualiza o item ativo', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('link', { name: 'Pacientes' }))

    expect(screen.getByText('Conteúdo de pacientes')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Pacientes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pacientes' })).toHaveAttribute('aria-current', 'page')
  })

  it('abre e fecha o menu mobile e fecha ao navegar', async () => {
    const user = userEvent.setup()
    renderLayout()

    expect(
      screen.queryByRole('complementary', { name: 'Menu de navegação mobile' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Abrir menu' }))

    const mobileMenu = screen.getByRole('complementary', { name: 'Menu de navegação mobile' })
    expect(mobileMenu).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute('aria-expanded', 'true')

    await user.click(within(mobileMenu).getByRole('link', { name: 'Psicólogos' }))

    expect(screen.getByText('Conteúdo de psicólogos')).toBeInTheDocument()
    expect(
      screen.queryByRole('complementary', { name: 'Menu de navegação mobile' }),
    ).not.toBeInTheDocument()
  })

  it('fecha o menu mobile pelo overlay', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Abrir menu' }))
    await user.click(screen.getByRole('button', { name: 'Fechar overlay do menu' }))

    expect(
      screen.queryByRole('complementary', { name: 'Menu de navegação mobile' }),
    ).not.toBeInTheDocument()
  })

  it('exibe o usuário autenticado e permite acionar o logout', async () => {
    const user = userEvent.setup()
    renderLayout()

    expect(screen.getAllByText('Administrador Geral').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Administrador').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Sair da conta' }))
    expect(authMock.logout).toHaveBeenCalled()
  })
})
