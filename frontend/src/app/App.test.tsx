import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser, Perfil } from '../features/auth/types/auth'
import { SESSION_STORAGE_KEY } from '../features/auth/utils/session'
import { App } from './App'
import { appRouteTree } from './router'

const userHooks = vi.hoisted(() => ({
  useUsers: vi.fn(),
  useProfiles: vi.fn(),
  useCreateUser: vi.fn(),
  useUpdateUser: vi.fn(),
}))

vi.mock('../features/users/hooks/useUsers', () => ({ useUsers: userHooks.useUsers }))
vi.mock('../features/users/hooks/useProfiles', () => ({ useProfiles: userHooks.useProfiles }))
vi.mock('../features/users/hooks/useUserMutations', () => ({
  useCreateUser: userHooks.useCreateUser,
  useUpdateUser: userHooks.useUpdateUser,
}))

const psychologistHooks = vi.hoisted(() => ({
  usePsychologists: vi.fn(),
  useCreatePsychologist: vi.fn(),
}))

vi.mock('../features/psychologists/hooks/usePsychologists', () => ({
  usePsychologists: psychologistHooks.usePsychologists,
  useCreatePsychologist: psychologistHooks.useCreatePsychologist,
}))

// A rota /dashboard agora monta os dashboards, que consomem usePatients().
const patientHooks = vi.hoisted(() => ({ usePatients: vi.fn() }))

vi.mock('../features/patients/hooks/usePatients', () => ({
  usePatients: patientHooks.usePatients,
}))

type InitialEntry = string | { pathname: string; state?: unknown }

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

function psychologistForRoute() {
  return {
    id: 9,
    usuario_id: 2,
    crp: 'CRP-12345',
    area_atuacao: 'Psicologia Clínica',
    telefone: null,
    minibio: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    usuario: {
      id: 2,
      nome: 'Dra. Carla Dias',
      email: 'carla@psicogestao.com',
      perfil: 'psicologo' as const,
      situacao: 'ativo' as const,
    },
  }
}

function seedSession(perfil: Perfil) {
  window.sessionStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({ token: `token-${perfil}`, usuario: userFor(perfil) }),
  )
}

function renderRoute(initialEntry: InitialEntry) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  })
  const router = createMemoryRouter(appRouteTree, {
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

describe('App', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    window.history.pushState({}, '', '/')

    userHooks.useUsers.mockReset()
    userHooks.useProfiles.mockReset()
    userHooks.useCreateUser.mockReset()
    userHooks.useUpdateUser.mockReset()

    const admin = userFor('administrador')
    const profiles = [
      { id: 27, nome: 'psicologo', descricao: null },
      { id: 1, nome: 'administrador', descricao: null },
    ]
    const queryState = {
      data: undefined,
      error: null,
      isPending: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    }
    const mutation = {
      mutateAsync: vi.fn().mockResolvedValue(admin),
      isPending: false,
      isError: false,
      error: null,
    }

    userHooks.useUsers.mockReturnValue({ ...queryState, data: [admin] })
    userHooks.useProfiles.mockReturnValue({ ...queryState, data: profiles })
    userHooks.useCreateUser.mockReturnValue(mutation)
    userHooks.useUpdateUser.mockReturnValue(mutation)

    psychologistHooks.usePsychologists.mockReset()
    psychologistHooks.useCreatePsychologist.mockReset()
    psychologistHooks.usePsychologists.mockReturnValue({
      ...queryState,
      data: [psychologistForRoute()],
    })
    psychologistHooks.useCreatePsychologist.mockReturnValue(mutation)

    patientHooks.usePatients.mockReset()
    patientHooks.usePatients.mockReturnValue({ ...queryState, data: [] })
  })

  it('monta o roteador da aplicação via AppProviders', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
  })

  it('redireciona / para /login', async () => {
    const { router } = renderRoute('/')

    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('mantém /patients protegida quando não há sessão', async () => {
    const { router } = renderRoute('/patients')

    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('preserva state.from no redirecionamento da rota protegida', async () => {
    const { router } = renderRoute('/patients?busca=ana')

    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
    await waitFor(() =>
      expect(router.state.location.state).toEqual({ from: '/patients?busca=ana' }),
    )
  })

  it('exibe a rota pública de login quando não há sessão', async () => {
    const { router } = renderRoute('/login')

    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('redireciona usuário autenticado da rota pública para o destino permitido', async () => {
    seedSession('administrador')
    const { router } = renderRoute({ pathname: '/login', state: { from: '/psychologists' } })

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Psicólogos' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Psicólogos cadastrados' })).toBeInTheDocument()
    expect(
      screen.queryByText(/esta área terá sua funcionalidade implementada/i),
    ).not.toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/psychologists'))
  })

  it('mantém a sessão restaurada na rota protegida', async () => {
    seedSession('administrador')
    renderRoute('/dashboard')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
  })

  it('bloqueia perfil não autorizado com RoleGuard', async () => {
    seedSession('atendente')
    const { router } = renderRoute('/audit')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
  })

  it('renderiza a UsersPage real na rota /users', async () => {
    seedSession('administrador')
    renderRoute('/users')

    expect(await screen.findByRole('heading', { level: 2, name: 'Usuários' })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Usuários cadastrados' })).toBeInTheDocument()
    expect(
      screen.queryByText(/esta área terá sua funcionalidade implementada/i),
    ).not.toBeInTheDocument()
  })

  it('bloqueia psicólogo em /users', async () => {
    seedSession('psicologo')
    const { router } = renderRoute('/users')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
  })

  it('renderiza a PsychologistsPage real na rota /psychologists', async () => {
    seedSession('administrador')
    const { router } = renderRoute('/psychologists')

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Psicólogos' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Psicólogos cadastrados' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /novo psicólogo/i })).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/psychologists'))
  })

  it('mantém atendente em modo somente leitura em /psychologists', async () => {
    seedSession('atendente')
    const { router } = renderRoute('/psychologists')

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Psicólogos' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Psicólogos cadastrados' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /novo psicólogo/i })).not.toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/psychologists'))
  })

  it('bloqueia psicólogo em /psychologists', async () => {
    seedSession('psicologo')
    const { router } = renderRoute('/psychologists')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'))
  })

  it('exibe fallback para rota inexistente', async () => {
    renderRoute('/rota-inexistente')

    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' }),
    ).toBeInTheDocument()
  })
})
