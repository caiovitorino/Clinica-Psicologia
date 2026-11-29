import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRouter } from '../../../app/router'
import type { Patient } from '../../patients/types/patient'
import { AuthProvider } from '../context/AuthContext'
import type { AuthUser, Perfil } from '../types/auth'
import { SESSION_STORAGE_KEY } from '../utils/session'

const patientHook = vi.hoisted(() => ({ usePatient: vi.fn() }))

vi.mock('../../patients/hooks/usePatient', () => ({ usePatient: patientHook.usePatient }))

// A rota /dashboard agora monta os dashboards, que consomem usePatients().
const patientsHook = vi.hoisted(() => ({ usePatients: vi.fn() }))

vi.mock('../../patients/hooks/usePatients', () => ({
  usePatients: patientsHook.usePatients,
}))

const usersHook = vi.hoisted(() => ({
  useUsers: vi.fn(),
  useProfiles: vi.fn(),
  useCreateUser: vi.fn(),
  useUpdateUser: vi.fn(),
}))

vi.mock('../../users/hooks/useUsers', () => ({ useUsers: usersHook.useUsers }))
vi.mock('../../users/hooks/useProfiles', () => ({ useProfiles: usersHook.useProfiles }))
vi.mock('../../users/hooks/useUserMutations', () => ({
  useCreateUser: usersHook.useCreateUser,
  useUpdateUser: usersHook.useUpdateUser,
}))

const psychologistHook = vi.hoisted(() => ({
  usePsychologists: vi.fn(),
  useCreatePsychologist: vi.fn(),
}))

vi.mock('../../psychologists/hooks/usePsychologists', () => ({
  usePsychologists: psychologistHook.usePsychologists,
  useCreatePsychologist: psychologistHook.useCreatePsychologist,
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

function patientForGuard(): Patient {
  return {
    id: 1,
    nome: 'Paciente de Teste',
    email: 'paciente@exemplo.com',
    telefone: '(71) 99999-0001',
    data_nascimento: '1990-04-12T00:00:00.000Z',
    contato_emergencia: null,
    observacoes_administrativas: null,
    situacao: 'ativo',
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
  }
}

function psychologistForGuard() {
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

function renderRoute(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('proteção de rotas', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    patientHook.usePatient.mockReturnValue({
      data: patientForGuard(),
      isPending: false,
      isError: false,
      error: null,
      isFetching: false,
      refetch: vi.fn(),
    })

    usersHook.useUsers.mockReset()
    usersHook.useProfiles.mockReset()
    usersHook.useCreateUser.mockReset()
    usersHook.useUpdateUser.mockReset()

    const admin = userFor('administrador')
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

    usersHook.useUsers.mockReturnValue({ ...queryState, data: [admin] })
    usersHook.useProfiles.mockReturnValue({
      ...queryState,
      data: [
        { id: 27, nome: 'psicologo', descricao: null },
        { id: 1, nome: 'administrador', descricao: null },
      ],
    })
    usersHook.useCreateUser.mockReturnValue(mutation)
    usersHook.useUpdateUser.mockReturnValue(mutation)

    patientsHook.usePatients.mockReset()
    patientsHook.usePatients.mockReturnValue({ ...queryState, data: [] })

    psychologistHook.usePsychologists.mockReset()
    psychologistHook.useCreatePsychologist.mockReset()
    psychologistHook.usePsychologists.mockReturnValue({
      ...queryState,
      data: [psychologistForGuard()],
    })
    psychologistHook.useCreatePsychologist.mockReturnValue(mutation)
  })

  it('redireciona usuário não autenticado para /login', async () => {
    renderRoute('/dashboard')

    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
  })

  it('protege as rotas de cadastro e edição de pacientes', async () => {
    renderRoute('/patients/new')
    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
  })

  it('protege a rota de edição de paciente', async () => {
    renderRoute('/patients/7/edit')
    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
  })

  it('protege a rota de detalhes de paciente', async () => {
    renderRoute('/patients/1')
    expect(await screen.findByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
  })

  it('permite o dashboard para usuário autenticado', async () => {
    seedSession('administrador')
    renderRoute('/dashboard')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
  })

  it('redireciona usuário autenticado que acessa /login', async () => {
    seedSession('administrador')
    renderRoute('/login')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
  })

  it('bloqueia psicólogo em rota de auditoria', async () => {
    seedSession('psicologo')
    renderRoute('/audit')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
  })

  it('bloqueia atendente em rota de auditoria', async () => {
    seedSession('atendente')
    renderRoute('/audit')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
  })

  it('permite atendente acessar a UsersPage em /users', async () => {
    seedSession('atendente')
    renderRoute('/users')

    expect(await screen.findByRole('heading', { level: 2, name: 'Usuários' })).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Usuários cadastrados' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /novo usuário/i })).not.toBeInTheDocument()
  })

  it('bloqueia psicólogo em rota de psicólogos', async () => {
    seedSession('psicologo')
    renderRoute('/psychologists')

    expect(await screen.findByRole('heading', { level: 1, name: 'Visão geral' })).toBeInTheDocument()
  })

  it.each(['administrador', 'atendente'] as const)(
    'permite %s acessar a PsychologistsPage em /psychologists',
    async (perfil) => {
      seedSession(perfil)
      renderRoute('/psychologists')

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Psicólogos' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('table', { name: 'Psicólogos cadastrados' })).toBeInTheDocument()
      expect(screen.queryByText(/esta área terá sua funcionalidade implementada/i)).not.toBeInTheDocument()
    },
  )

  it('mantém atendente em modo somente leitura em /psychologists', async () => {
    seedSession('atendente')
    renderRoute('/psychologists')

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Psicólogos' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /novo psicólogo/i })).not.toBeInTheDocument()
  })

  it('permite administrador abrir o cadastro em /psychologists', async () => {
    seedSession('administrador')
    renderRoute('/psychologists')

    expect(
      await screen.findByRole('button', { name: /novo psicólogo/i }),
    ).toBeInTheDocument()
  })

  it.each(['administrador', 'atendente', 'psicologo'] as const)(
    'permite %s acessar /patients/new',
    async (perfil) => {
      seedSession(perfil)
      renderRoute('/patients/new')

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Novo paciente' }),
      ).toBeInTheDocument()
    },
  )

  it.each(['administrador', 'atendente', 'psicologo'] as const)(
    'permite %s acessar /patients/:id/edit',
    async (perfil) => {
      seedSession(perfil)
      renderRoute('/patients/1/edit')

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Editar paciente' }),
      ).toBeInTheDocument()
      expect(screen.getByLabelText(/nome/i)).toHaveValue('Paciente de Teste')
    },
  )

  it.each(['administrador', 'atendente', 'psicologo'] as const)(
    'permite %s acessar /patients/:id',
    async (perfil) => {
      seedSession(perfil)
      renderRoute('/patients/1')

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Detalhes do paciente' }),
      ).toBeInTheDocument()
      expect(screen.getAllByText('Paciente de Teste').length).toBeGreaterThan(0)
    },
  )
})
