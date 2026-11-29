import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Patient } from '../../patients/types/patient'
import type { Psychologist } from '../../psychologists/types/psychologist'
import { apiClient } from '../../../shared/api/client'
import type { User } from '../../users/types/user'
import { AdminDashboard } from './AdminDashboard'

const dashboardHooks = vi.hoisted(() => ({
  useUsers: vi.fn(),
  usePsychologists: vi.fn(),
  usePatients: vi.fn(),
  useAuditLogs: vi.fn(),
}))

vi.mock('../../users/hooks/useUsers', () => ({
  useUsers: dashboardHooks.useUsers,
}))

vi.mock('../../psychologists/hooks/usePsychologists', () => ({
  usePsychologists: dashboardHooks.usePsychologists,
}))

vi.mock('../../patients/hooks/usePatients', () => ({
  usePatients: dashboardHooks.usePatients,
}))

vi.mock('../../audit/hooks/useAuditLogs', () => ({
  useAuditLogs: dashboardHooks.useAuditLogs,
}))

interface QueryState<T> {
  data: T | undefined
  error: Error | null
  isPending: boolean
  isError: boolean
  isFetching: boolean
  refetch: ReturnType<typeof vi.fn>
}

type UserQuery = QueryState<User[]>
type PsychologistQuery = QueryState<Psychologist[]>
type PatientQuery = QueryState<Patient[]>

interface DashboardQueries {
  users: UserQuery
  psychologists: PsychologistQuery
  patients: PatientQuery
}

function queryState<T>(
  data: T | undefined,
  overrides: Partial<QueryState<T>> = {},
): QueryState<T> {
  return {
    data,
    error: null,
    isPending: data === undefined,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
    ...overrides,
  }
}

function setQueries(queries: DashboardQueries): DashboardQueries {
  dashboardHooks.useUsers.mockReturnValue(queries.users)
  dashboardHooks.usePsychologists.mockReturnValue(queries.psychologists)
  dashboardHooks.usePatients.mockReturnValue(queries.patients)
  return queries
}

function makeUser(
  overrides: Partial<User> & Pick<User, 'id' | 'nome' | 'email'>,
): User {
  return {
    perfil_id: 1,
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: '2026-11-29T10:00:00.000Z',
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

function makePsychologist(
  id: number,
  situacao: Psychologist['usuario']['situacao'],
): Psychologist {
  return {
    id,
    usuario_id: id + 100,
    crp: `CRP-${id}`,
    area_atuacao: 'Clínica geral',
    telefone: null,
    minibio: null,
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    usuario: {
      id: id + 100,
      nome: `Psicólogo ${id}`,
      email: `psicologo${id}@exemplo.com`,
      perfil: 'psicologo',
      situacao,
    },
  }
}

function makePatient(
  overrides: Partial<Patient> & Pick<Patient, 'id' | 'nome' | 'data_nascimento'>,
): Patient {
  return {
    email: null,
    telefone: null,
    contato_emergencia: null,
    observacoes_administrativas: null,
    situacao: 'ativo',
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

const userFixtures: User[] = [
  makeUser({
    id: 1,
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: '2026-11-29T10:00:00.000Z',
  }),
  makeUser({
    id: 2,
    nome: 'Bruno Lima',
    email: 'bruno@psicogestao.com',
    perfil: 'psicologo',
    situacao: 'inativo',
    ultimo_login: null,
  }),
  makeUser({
    id: 3,
    nome: 'Carla Mendes',
    email: 'carla@psicogestao.com',
    perfil: 'atendente',
    situacao: 'bloqueado',
    ultimo_login: null,
  }),
  makeUser({
    id: 4,
    nome: 'Diego Rocha',
    email: 'diego@psicogestao.com',
    perfil: 'atendente',
    situacao: 'ativo',
    ultimo_login: '2026-11-29T11:00:00.000Z',
  }),
]

const psychologistFixtures: Psychologist[] = [
  makePsychologist(1, 'ativo'),
  makePsychologist(2, 'ativo'),
  makePsychologist(3, 'inativo'),
  makePsychologist(4, 'bloqueado'),
]

const patientFixtures: Patient[] = [
  makePatient({
    id: 1,
    nome: 'Marina Costa',
    data_nascimento: '1990-01-10T00:00:00.000Z',
    situacao: 'ativo',
  }),
  makePatient({
    id: 2,
    nome: 'Rafael Nunes',
    data_nascimento: '1992-03-15T00:00:00.000Z',
    situacao: 'ativo',
  }),
  makePatient({
    id: 3,
    nome: 'Helena Dias',
    data_nascimento: '1988-07-21T00:00:00.000Z',
    situacao: 'inativo',
  }),
]

function mockSuccess(
  options: {
    users?: User[]
    psychologists?: Psychologist[]
    patients?: Patient[]
    isFetching?: boolean
  } = {},
): DashboardQueries {
  const isFetching = options.isFetching ?? false

  return setQueries({
    users: queryState(options.users ?? userFixtures, { isFetching }),
    psychologists: queryState(options.psychologists ?? psychologistFixtures, {
      isFetching,
    }),
    patients: queryState(options.patients ?? patientFixtures, { isFetching }),
  })
}

function mockInitialLoading(): DashboardQueries {
  return setQueries({
    users: queryState<User[]>(undefined, { isPending: true, isFetching: true }),
    psychologists: queryState(psychologistFixtures),
    patients: queryState(patientFixtures),
  })
}

function mockInitialError(): DashboardQueries {
  return setQueries({
    users: queryState<User[]>(undefined, {
      isError: true,
      error: new Error('Falha ao carregar usuários'),
    }),
    psychologists: queryState(psychologistFixtures),
    patients: queryState(patientFixtures),
  })
}

function getMetricValue(title: string): string {
  const card = screen.getByRole('article', { name: title })
  const value = card.querySelector('dd')

  if (!value) throw new Error(`Valor não encontrado no indicador: ${title}`)
  return value.textContent ?? ''
}

beforeEach(() => {
  vi.clearAllMocks()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AdminDashboard', () => {
  it('renderiza as três seções administrativas', () => {
    mockSuccess()
    render(<AdminDashboard />)

    expect(screen.getByRole('region', { name: 'Usuários' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Psicólogos' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Pacientes' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Usuários' })).toBeInTheDocument()
  })

  it('calcula os totais a partir dos dados reais dos hooks', () => {
    mockSuccess()
    render(<AdminDashboard />)

    expect(getMetricValue('Total de usuários')).toBe('4')
    expect(getMetricValue('Total de psicólogos')).toBe('4')
    expect(getMetricValue('Total de pacientes')).toBe('3')
  })

  it('renderiza usuários por situação', () => {
    mockSuccess()
    render(<AdminDashboard />)

    expect(getMetricValue('Usuários ativos')).toBe('2')
    expect(getMetricValue('Usuários inativos')).toBe('1')
    expect(getMetricValue('Usuários bloqueados')).toBe('1')
  })

  it('renderiza usuários por perfil e sem último login', () => {
    mockSuccess()
    render(<AdminDashboard />)

    expect(getMetricValue('Administradores')).toBe('1')
    expect(getMetricValue('Psicólogos (perfil)')).toBe('1')
    expect(getMetricValue('Atendentes')).toBe('2')
    expect(getMetricValue('Sem último login')).toBe('2')
  })

  it('renderiza indicadores dos psicólogos pela conta associada', () => {
    mockSuccess()
    render(<AdminDashboard />)

    expect(getMetricValue('Contas ativas')).toBe('2')
    expect(getMetricValue('Contas inativas')).toBe('1')
    expect(getMetricValue('Contas bloqueadas')).toBe('1')
  })

  it('renderiza indicadores dos pacientes', () => {
    mockSuccess()
    render(<AdminDashboard />)

    expect(getMetricValue('Total de pacientes')).toBe('3')
    expect(getMetricValue('Pacientes ativos')).toBe('2')
    expect(getMetricValue('Pacientes inativos')).toBe('1')
  })

  it('exibe carregamento inicial quando alguma consulta está pendente sem dados', () => {
    mockInitialLoading()
    render(<AdminDashboard />)

    expect(screen.getByRole('status')).toHaveTextContent('Carregando indicadores...')
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('exibe erro e não mostra indicadores parciais quando uma consulta falha sem dados', () => {
    mockInitialError()
    render(<AdminDashboard />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os indicadores.',
    )
    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  it('permite tentar novamente somente as consultas necessárias', async () => {
    const user = userEvent.setup()
    const queries = mockInitialError()

    render(<AdminDashboard />)
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))

    expect(queries.users.refetch).toHaveBeenCalledTimes(1)
    expect(queries.psychologists.refetch).not.toHaveBeenCalled()
    expect(queries.patients.refetch).not.toHaveBeenCalled()
  })

  it('trata listas vazias com sucesso como zero registros', () => {
    mockSuccess({ users: [], psychologists: [], patients: [] })
    render(<AdminDashboard />)

    const titulos = [
      'Total de usuários',
      'Usuários ativos',
      'Usuários inativos',
      'Usuários bloqueados',
      'Administradores',
      'Psicólogos (perfil)',
      'Atendentes',
      'Sem último login',
      'Total de psicólogos',
      'Contas ativas',
      'Contas inativas',
      'Contas bloqueadas',
      'Total de pacientes',
      'Pacientes ativos',
      'Pacientes inativos',
    ]

    for (const titulo of titulos) {
      expect(getMetricValue(titulo)).toBe('0')
    }

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText('Nenhum dado disponível para os indicadores.')).not.toBeInTheDocument()
  })

  it('mantém os valores anteriores visíveis durante atualização em segundo plano', () => {
    mockSuccess({ isFetching: true })
    render(<AdminDashboard />)

    expect(screen.getByRole('status')).toHaveTextContent('Atualizando indicadores...')
    expect(getMetricValue('Total de usuários')).toBe('4')
    expect(getMetricValue('Total de pacientes')).toBe('3')
    expect(screen.queryByText('Carregando indicadores...')).not.toBeInTheDocument()
  })

  it('não chama useAuditLogs nem exibe informações de auditoria', () => {
    mockSuccess()
    render(<AdminDashboard />)

    expect(dashboardHooks.useAuditLogs).not.toHaveBeenCalled()
    expect(screen.queryByText(/auditoria/i)).not.toBeInTheDocument()
  })

  it('não realiza chamadas HTTP diretamente', () => {
    const never = () => new Promise<never>(() => {})
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(never)
    const postSpy = vi.spyOn(apiClient, 'post').mockImplementation(never)
    const patchSpy = vi.spyOn(apiClient, 'patch').mockImplementation(never)
    const deleteSpy = vi.spyOn(apiClient, 'delete').mockImplementation(never)
    const requestSpy = vi.spyOn(apiClient, 'request').mockImplementation(never)
    const fetchSpy = vi.fn<typeof fetch>()
    vi.stubGlobal('fetch', fetchSpy)

    mockSuccess()
    render(<AdminDashboard />)

    expect(getSpy).not.toHaveBeenCalled()
    expect(postSpy).not.toHaveBeenCalled()
    expect(patchSpy).not.toHaveBeenCalled()
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(requestSpy).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('não depende de números fictícios: os valores acompanham os dados recebidos', () => {
    mockSuccess({
      users: [
        makeUser({
          id: 1,
          nome: 'Usuário único',
          email: 'unico@exemplo.com',
        }),
      ],
      psychologists: [],
      patients: [],
    })

    const { unmount } = render(<AdminDashboard />)
    expect(getMetricValue('Total de usuários')).toBe('1')
    unmount()

    mockSuccess({
      users: [
        makeUser({ id: 1, nome: 'U1', email: 'u1@exemplo.com' }),
        makeUser({ id: 2, nome: 'U2', email: 'u2@exemplo.com' }),
        makeUser({ id: 3, nome: 'U3', email: 'u3@exemplo.com' }),
        makeUser({ id: 4, nome: 'U4', email: 'u4@exemplo.com' }),
        makeUser({ id: 5, nome: 'U5', email: 'u5@exemplo.com' }),
        makeUser({ id: 6, nome: 'U6', email: 'u6@exemplo.com' }),
        makeUser({ id: 7, nome: 'U7', email: 'u7@exemplo.com' }),
      ],
      psychologists: [],
      patients: [],
    })

    render(<AdminDashboard />)
    expect(getMetricValue('Total de usuários')).toBe('7')
  })
})
