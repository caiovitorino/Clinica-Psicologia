import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser, Perfil } from '../features/auth/types/auth'
import type { Patient } from '../features/patients/types/patient'
import type { Psychologist } from '../features/psychologists/types/psychologist'
import type { User } from '../features/users/types/user'
import { appRoutes } from './router'

const authState = vi.hoisted(() => ({
  current: {
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
    isLoggingOut: false,
    login: vi.fn(),
    logout: vi.fn(),
  },
}))

const dashboardHooks = vi.hoisted(() => ({
  useUsers: vi.fn(),
  usePsychologists: vi.fn(),
  usePatients: vi.fn(),
}))

vi.mock('../features/auth/hooks/useAuth', () => ({
  useAuth: () => authState.current,
}))

vi.mock('../features/users/hooks/useUsers', () => ({
  useUsers: dashboardHooks.useUsers,
}))

vi.mock('../features/psychologists/hooks/usePsychologists', () => ({
  usePsychologists: dashboardHooks.usePsychologists,
}))

vi.mock('../features/patients/hooks/usePatients', () => ({
  usePatients: dashboardHooks.usePatients,
}))

interface QueryState<T> {
  data: T
  error: null
  isPending: boolean
  isError: boolean
  isFetching: boolean
  refetch: ReturnType<typeof vi.fn>
}

function queryState<T>(data: T): QueryState<T> {
  return {
    data,
    error: null,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }
}

const userFixture: User = {
  id: 1,
  nome: 'Ana Souza',
  email: 'ana@psicogestao.com',
  perfil_id: 1,
  perfil: 'administrador',
  situacao: 'ativo',
  ultimo_login: '2026-11-29T10:00:00.000Z',
  criado_em: '2026-11-28T12:00:00.000Z',
  atualizado_em: '2026-11-28T12:00:00.000Z',
}

const psychologistFixture: Psychologist = {
  id: 10,
  usuario_id: 2,
  crp: 'CRP-12345',
  area_atuacao: 'Clínica geral',
  telefone: null,
  minibio: null,
  criado_em: '2026-11-28T12:00:00.000Z',
  atualizado_em: '2026-11-28T12:00:00.000Z',
  usuario: {
    id: 2,
    nome: 'Dra. Carla Dias',
    email: 'carla@psicogestao.com',
    perfil: 'psicologo',
    situacao: 'ativo',
  },
}

const patientFixture: Patient = {
  id: 20,
  nome: 'Marina Costa',
  email: 'marina@exemplo.com',
  telefone: '(71) 99999-0001',
  data_nascimento: '1990-01-10T00:00:00.000Z',
  contato_emergencia: null,
  observacoes_administrativas: null,
  situacao: 'ativo',
  criado_em: '2026-11-28T12:00:00.000Z',
  atualizado_em: '2026-11-28T12:00:00.000Z',
}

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

function setAuthenticated(perfil: Perfil): AuthUser {
  const user = userFor(perfil)
  Object.assign(authState.current, {
    user,
    token: `token-${perfil}`,
    isLoading: false,
    isAuthenticated: true,
    isLoggingOut: false,
  })
  return user
}

function setLoading() {
  Object.assign(authState.current, {
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
    isLoggingOut: false,
  })
}

function setUnauthenticated() {
  Object.assign(authState.current, {
    user: null,
    token: null,
    isLoading: false,
    isAuthenticated: false,
    isLoggingOut: false,
  })
}

type InitialEntry = string | { pathname: string; state?: unknown }

function renderRoute(initialEntry: InitialEntry = '/dashboard') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  })

  return {
    router,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  }
}

function expectAdminDashboard() {
  expect(screen.getByRole('region', { name: 'Usuários' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Psicólogos' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Pacientes' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Meus pacientes' })).not.toBeInTheDocument()
}

function expectPsychologistDashboard() {
  expect(screen.getByRole('region', { name: 'Meus pacientes' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Usuários' })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Psicólogos' })).not.toBeInTheDocument()
}

function expectNoDashboard() {
  expect(screen.queryByRole('region', { name: 'Usuários' })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Psicólogos' })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Pacientes' })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Meus pacientes' })).not.toBeInTheDocument()
}

beforeEach(() => {
  vi.clearAllMocks()
  setUnauthenticated()

  dashboardHooks.useUsers.mockReturnValue(queryState([userFixture]))
  dashboardHooks.usePsychologists.mockReturnValue(queryState([psychologistFixture]))
  dashboardHooks.usePatients.mockReturnValue(queryState([patientFixture]))
})

describe('integração dos dashboards na rota /dashboard', () => {
  it.each(['administrador', 'atendente'] as const)(
    '%s visualiza o AdminDashboard',
    async (perfil) => {
      setAuthenticated(perfil)
      const { router } = renderRoute()

      expect(await screen.findByRole('region', { name: 'Usuários' })).toBeInTheDocument()
      expectAdminDashboard()
      expect(router.state.location.pathname).toBe('/dashboard')
      expect(dashboardHooks.useUsers).toHaveBeenCalled()
      expect(dashboardHooks.usePsychologists).toHaveBeenCalled()
      expect(dashboardHooks.usePatients).toHaveBeenCalled()
    },
  )

  it('psicologo visualiza o PsychologistDashboard', async () => {
    setAuthenticated('psicologo')
    const { router } = renderRoute()

    expect(await screen.findByRole('region', { name: 'Meus pacientes' })).toBeInTheDocument()
    expectPsychologistDashboard()
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(dashboardHooks.usePatients).toHaveBeenCalled()
    expect(dashboardHooks.useUsers).not.toHaveBeenCalled()
    expect(dashboardHooks.usePsychologists).not.toHaveBeenCalled()
  })

  it('perfil desconhecido não visualiza nenhum dashboard', async () => {
    setAuthenticated('administrador')
    Object.assign(authState.current, {
      user: { ...userFor('administrador'), perfil: 'desconhecido' } as unknown as AuthUser,
    })
    const { router } = renderRoute()

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Acesso negado' }),
    ).toBeInTheDocument()
    expectNoDashboard()
    expect(router.state.location.pathname).toBe('/dashboard')
    expect(dashboardHooks.useUsers).not.toHaveBeenCalled()
    expect(dashboardHooks.usePsychologists).not.toHaveBeenCalled()
    expect(dashboardHooks.usePatients).not.toHaveBeenCalled()
  })

  it('usuário não autenticado não visualiza nenhum dashboard', async () => {
    setUnauthenticated()
    const { router } = renderRoute()

    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
    expectNoDashboard()
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(router.state.location.state).toEqual({ from: '/dashboard' })
    expect(dashboardHooks.useUsers).not.toHaveBeenCalled()
    expect(dashboardHooks.usePsychologists).not.toHaveBeenCalled()
    expect(dashboardHooks.usePatients).not.toHaveBeenCalled()
  })

  it('respeita o carregamento da autenticação antes de escolher o dashboard', () => {
    setLoading()
    renderRoute()

    expect(screen.getByRole('status')).toHaveTextContent('Verificando sessão...')
    expectNoDashboard()
    expect(screen.queryByRole('heading', { name: 'Bem-vindo' })).not.toBeInTheDocument()
    expect(dashboardHooks.useUsers).not.toHaveBeenCalled()
    expect(dashboardHooks.usePsychologists).not.toHaveBeenCalled()
    expect(dashboardHooks.usePatients).not.toHaveBeenCalled()
  })

  it('mantém a rota dentro do AppLayout original', async () => {
    setAuthenticated('administrador')
    renderRoute()

    await screen.findByRole('region', { name: 'Usuários' })

    expect(screen.getByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(
      screen.getByRole('navigation', { name: 'Navegação principal' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/esta área terá sua funcionalidade implementada/i)).not.toBeInTheDocument()
  })

  it('não duplica Header, AppLayout ou navegação', async () => {
    setAuthenticated('psicologo')
    renderRoute()

    await screen.findByRole('region', { name: 'Meus pacientes' })

    expect(screen.getAllByRole('button', { name: 'Sair da conta' })).toHaveLength(1)
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getAllByRole('heading', { level: 1, name: 'Visão geral' })).toHaveLength(1)
    expect(screen.getAllByRole('navigation', { name: 'Navegação principal' })).toHaveLength(1)
    expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1)
  })

  it('preserva a navegação existente para cada perfil', async () => {
    setAuthenticated('administrador')
    renderRoute()
    await screen.findByRole('region', { name: 'Usuários' })

    const nav = screen.getByRole('navigation', { name: 'Navegação principal' })
    expect(within(nav).getByRole('link', { name: /visão geral/i })).toHaveAttribute(
      'href',
      '/dashboard',
    )
    expect(within(nav).getByRole('link', { name: /pacientes/i })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: /psicólogos/i })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: /usuários/i })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: /auditoria/i })).toBeInTheDocument()
  })

  it.each([
    ['administrador', 'Meus pacientes'],
    ['atendente', 'Meus pacientes'],
    ['psicologo', 'Usuários'],
  ] as const)('%s não renderiza o dashboard incorreto', async (perfil, regiaoIncorreta) => {
    setAuthenticated(perfil)
    renderRoute()

    await waitFor(() =>
      expect(screen.queryByRole('region', { name: regiaoIncorreta })).not.toBeInTheDocument(),
    )
  })
})
