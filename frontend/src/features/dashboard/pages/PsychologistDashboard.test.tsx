import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../../../shared/api/client'
import type { Patient } from '../../patients/types/patient'
import { calculatePsychologistPatientMetrics } from '../utils/dashboardMetrics'
import { PsychologistDashboard } from './PsychologistDashboard'

const dashboardHooks = vi.hoisted(() => ({
  usePatients: vi.fn(),
  useUsers: vi.fn(),
  usePsychologists: vi.fn(),
  useAuth: vi.fn(),
  useAuditLogs: vi.fn(),
}))

vi.mock('../../patients/hooks/usePatients', () => ({
  usePatients: dashboardHooks.usePatients,
}))

vi.mock('../../users/hooks/useUsers', () => ({
  useUsers: dashboardHooks.useUsers,
}))

vi.mock('../../psychologists/hooks/usePsychologists', () => ({
  usePsychologists: dashboardHooks.usePsychologists,
}))

vi.mock('../../auth/hooks/useAuth', () => ({
  useAuth: dashboardHooks.useAuth,
}))

vi.mock('../../audit/hooks/useAuditLogs', () => ({
  useAuditLogs: dashboardHooks.useAuditLogs,
}))

interface PatientQueryState {
  data: Patient[] | undefined
  error: Error | null
  isPending: boolean
  isError: boolean
  isFetching: boolean
  refetch: ReturnType<typeof vi.fn>
}

function queryState(
  data: Patient[] | undefined,
  overrides: Partial<PatientQueryState> = {},
): PatientQueryState {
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

function mockHook(state: PatientQueryState): PatientQueryState {
  dashboardHooks.usePatients.mockReturnValue(state)
  return state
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

const patients: Patient[] = [
  makePatient({
    id: 1,
    nome: 'Marina Costa',
    data_nascimento: '1990-01-10T00:00:00.000Z',
    email: 'marina@exemplo.com',
    telefone: '(71) 99999-0001',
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
    email: '',
    telefone: '   ',
    situacao: 'inativo',
  }),
  makePatient({
    id: 4,
    nome: 'Paula Rocha',
    data_nascimento: '1995-09-02T00:00:00.000Z',
    email: 'paula@exemplo.com',
    telefone: '(71) 88888-0002',
    situacao: 'ativo',
  }),
]

function mockSuccess(
  data: Patient[] = patients,
  overrides: Partial<PatientQueryState> = {},
): PatientQueryState {
  return mockHook(queryState(data, overrides))
}

function mockLoading(): PatientQueryState {
  return mockHook(
    queryState(undefined, { isPending: true, isFetching: true }),
  )
}

function mockError(): PatientQueryState {
  return mockHook(
    queryState(undefined, {
      isError: true,
      error: new Error('Falha ao carregar pacientes'),
    }),
  )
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

describe('PsychologistDashboard', () => {
  it('renderiza a visão do psicólogo com sua seção de pacientes', () => {
    mockSuccess()
    render(<PsychologistDashboard />)

    expect(screen.getByRole('region', { name: 'Meus pacientes' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Meus pacientes' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Total de pacientes' })).toBeInTheDocument()
  })

  it('exibe o total de pacientes', () => {
    mockSuccess()
    render(<PsychologistDashboard />)

    expect(getMetricValue('Total de pacientes')).toBe('4')
  })

  it('exibe pacientes ativos e inativos', () => {
    mockSuccess()
    render(<PsychologistDashboard />)

    expect(getMetricValue('Pacientes ativos')).toBe('3')
    expect(getMetricValue('Pacientes inativos')).toBe('1')
  })

  it('exibe pacientes com telefone e e-mail informados', () => {
    mockSuccess()
    render(<PsychologistDashboard />)

    expect(getMetricValue('Com telefone informado')).toBe('2')
    expect(getMetricValue('Com e-mail informado')).toBe('2')
  })

  it('usa os valores calculados pela função existente', () => {
    mockSuccess()
    render(<PsychologistDashboard />)

    const esperado = calculatePsychologistPatientMetrics(patients)

    expect(getMetricValue('Total de pacientes')).toBe(String(esperado.total))
    expect(getMetricValue('Pacientes ativos')).toBe(String(esperado.ativos))
    expect(getMetricValue('Pacientes inativos')).toBe(String(esperado.inativos))
    expect(getMetricValue('Com telefone informado')).toBe(String(esperado.comTelefone))
    expect(getMetricValue('Com e-mail informado')).toBe(String(esperado.comEmail))
  })

  it('exibe carregamento inicial sem indicadores zerados', () => {
    mockLoading()
    render(<PsychologistDashboard />)

    expect(screen.getByRole('status')).toHaveTextContent('Carregando indicadores...')
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('exibe erro sem dados e não mostra indicadores parciais', () => {
    mockError()
    render(<PsychologistDashboard />)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os indicadores.',
    )
    expect(screen.queryAllByRole('article')).toHaveLength(0)
  })

  it('permite tentar novamente usando o refetch do hook', async () => {
    const user = userEvent.setup()
    const query = mockError()

    render(<PsychologistDashboard />)
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))

    expect(query.refetch).toHaveBeenCalledTimes(1)
  })

  it('trata lista vazia com sucesso como zero registros', () => {
    mockSuccess([])
    render(<PsychologistDashboard />)

    const titulos = [
      'Total de pacientes',
      'Pacientes ativos',
      'Pacientes inativos',
      'Com telefone informado',
      'Com e-mail informado',
    ]

    for (const titulo of titulos) {
      expect(getMetricValue(titulo)).toBe('0')
    }

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('mantém os indicadores anteriores visíveis durante atualização em segundo plano', () => {
    mockSuccess(patients, { isFetching: true })
    render(<PsychologistDashboard />)

    expect(screen.getByRole('status')).toHaveTextContent('Atualizando indicadores...')
    expect(getMetricValue('Total de pacientes')).toBe('4')
    expect(getMetricValue('Pacientes ativos')).toBe('3')
    expect(screen.queryByText('Carregando indicadores...')).not.toBeInTheDocument()
  })

  it('não esconde dados anteriores se houver erro durante atualização', () => {
    mockSuccess(patients, {
      isError: true,
      error: new Error('Falha ao atualizar'),
      isFetching: false,
    })
    render(<PsychologistDashboard />)

    expect(getMetricValue('Total de pacientes')).toBe('4')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('usa exclusivamente usePatients', () => {
    mockSuccess()
    render(<PsychologistDashboard />)

    expect(dashboardHooks.usePatients).toHaveBeenCalledTimes(1)
    expect(dashboardHooks.useUsers).not.toHaveBeenCalled()
    expect(dashboardHooks.usePsychologists).not.toHaveBeenCalled()
    expect(dashboardHooks.useAuth).not.toHaveBeenCalled()
    expect(dashboardHooks.useAuditLogs).not.toHaveBeenCalled()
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
    render(<PsychologistDashboard />)

    expect(getSpy).not.toHaveBeenCalled()
    expect(postSpy).not.toHaveBeenCalled()
    expect(patchSpy).not.toHaveBeenCalled()
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(requestSpy).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('não filtra manualmente por psicólogo: conta todos os pacientes retornados', () => {
    const isoladosPelaApi: Patient[] = [
      makePatient({
        id: 901,
        nome: 'Paciente A',
        data_nascimento: '1980-01-01T00:00:00.000Z',
        situacao: 'ativo',
      }),
      makePatient({
        id: 902,
        nome: 'Paciente B',
        data_nascimento: '1981-02-02T00:00:00.000Z',
        situacao: 'inativo',
      }),
      makePatient({
        id: 903,
        nome: 'Paciente C',
        data_nascimento: '1982-03-03T00:00:00.000Z',
        situacao: 'ativo',
      }),
    ]

    mockSuccess(isoladosPelaApi)
    render(<PsychologistDashboard />)

    expect(getMetricValue('Total de pacientes')).toBe('3')
    expect(getMetricValue('Pacientes ativos')).toBe('2')
    expect(getMetricValue('Pacientes inativos')).toBe('1')
    expect(screen.queryByText(/filtrar por psicólogo/i)).not.toBeInTheDocument()
  })

  it('não exibe indicadores administrativos ou de auditoria', () => {
    mockSuccess()
    render(<PsychologistDashboard />)

    expect(screen.queryByRole('region', { name: 'Usuários' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Psicólogos' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('article', { name: 'Total de usuários' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('article', { name: 'Administradores' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('article', { name: 'Total de psicólogos' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/auditoria/i)).not.toBeInTheDocument()
    expect(dashboardHooks.useAuditLogs).not.toHaveBeenCalled()
  })
})
