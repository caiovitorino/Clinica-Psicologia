import userEvent from '@testing-library/user-event'
import { act, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Patient } from '../types/patient'
import { PatientsPage } from './PatientsPage'

const patientsHook = vi.hoisted(() => ({
  usePatients: vi.fn(),
  useUpdatePatientSituation: vi.fn(),
}))

vi.mock('../hooks/usePatients', () => ({
  usePatients: patientsHook.usePatients,
}))

vi.mock('../hooks/usePatientMutations', () => ({
  useUpdatePatientSituation: patientsHook.useUpdatePatientSituation,
}))

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 1,
    nome: 'Marcos Alves',
    email: 'marcos@exemplo.com',
    telefone: '(71) 99999-0001',
    data_nascimento: '1990-04-12T00:00:00.000Z',
    contato_emergencia: null,
    observacoes_administrativas: null,
    situacao: 'ativo',
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    ...overrides,
  }
}

const patients = [
  makePatient(),
  makePatient({
    id: 2,
    nome: 'Clara Lima',
    email: null,
    telefone: null,
    data_nascimento: '1995-04-10T00:00:00.000Z',
    situacao: 'inativo',
  }),
]

function renderPage() {
  return render(
    <MemoryRouter>
      <PatientsPage />
    </MemoryRouter>,
  )
}

function mockSuccess(data: Patient[] = patients, refetch = vi.fn()) {
  patientsHook.usePatients.mockReturnValue({
    data,
    error: null,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch,
  })
  return refetch
}

function mockSituationMutation(
  options: { mutateAsync?: ReturnType<typeof vi.fn>; isPending?: boolean } = {},
) {
  const mutateAsync = options.mutateAsync ?? vi.fn().mockResolvedValue(undefined)
  patientsHook.useUpdatePatientSituation.mockReturnValue({
    mutateAsync,
    isPending: options.isPending ?? false,
    isError: false,
    error: null,
  })
  return mutateAsync
}

function mockControlledSituationMutation(options: { forceIdle?: boolean } = {}) {
  let pending = false
  let resolveMutation: () => void = () => {}
  let rejectMutation: (reason?: unknown) => void = () => {}

  const mutateAsync = vi.fn().mockImplementation(
    () =>
      new Promise<void>((resolve, reject) => {
        pending = true
        resolveMutation = () => {
          pending = false
          resolve()
        }
        rejectMutation = (reason) => {
          pending = false
          reject(reason)
        }
      }),
  )

  patientsHook.useUpdatePatientSituation.mockImplementation(() => ({
    mutateAsync,
    isPending: options.forceIdle ? false : pending,
    isError: false,
    error: null,
  }))

  return {
    mutateAsync,
    resolve: () => resolveMutation(),
    reject: (reason?: unknown) => rejectMutation(reason),
  }
}

let confirmSpy: ReturnType<typeof vi.spyOn>

describe('PatientsPage', () => {
  beforeEach(() => {
    patientsHook.usePatients.mockReset()
    patientsHook.useUpdatePatientSituation.mockReset()
    mockSituationMutation()
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    confirmSpy.mockRestore()
  })

  it('exibe indicador de carregamento', () => {
    patientsHook.usePatients.mockReturnValue({
      data: undefined,
      error: null,
      isPending: true,
      isError: false,
      isFetching: true,
      refetch: vi.fn(),
    })

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Carregando pacientes...')
    expect(screen.queryByText(/pacientes encontrados/i)).not.toBeInTheDocument()
  })

  it('exibe erro amigável com opção de tentar novamente', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()

    patientsHook.usePatients.mockReturnValue({
      data: undefined,
      error: { error: { code: 'FORBIDDEN', message: 'Negado' } },
      isPending: false,
      isError: true,
      isFetching: false,
      refetch,
    })

    renderPage()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Você não tem permissão para visualizar estes pacientes.',
    )

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('desabilita nova tentativa enquanto recarrega', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()

    patientsHook.usePatients.mockReturnValue({
      data: undefined,
      error: { error: { code: 'INTERNAL_ERROR', message: 'Erro interno' } },
      isPending: false,
      isError: true,
      isFetching: true,
      refetch,
    })

    renderPage()

    const button = screen.getByRole('button', { name: /tentando/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')

    await user.click(button)
    expect(refetch).not.toHaveBeenCalled()
  })

  it('diferencia lista vazia de busca sem resultados', async () => {
    const user = userEvent.setup()

    mockSuccess([])
    const { unmount } = renderPage()
    expect(screen.getByText('Nenhum paciente cadastrado.')).toBeInTheDocument()
    unmount()

    mockSuccess(patients)
    renderPage()
    await user.type(screen.getByLabelText(/buscar pacientes/i), 'inexistente')
    expect(screen.getByText('Nenhum paciente corresponde à busca.')).toBeInTheDocument()
  })

  it('filtra por nome, e-mail e telefone e atualiza a contagem', async () => {
    const user = userEvent.setup()
    mockSuccess()

    renderPage()
    const search = screen.getByLabelText(/buscar pacientes/i)

    await user.type(search, 'CLARA')
    expect(screen.getAllByText('Clara Lima').length).toBeGreaterThan(0)
    expect(screen.queryByText('Marcos Alves')).not.toBeInTheDocument()
    expect(screen.getByText('1 paciente encontrado')).toBeInTheDocument()

    await user.clear(search)
    await user.type(search, '99999-0001')
    expect(screen.getByText('1 paciente encontrado')).toBeInTheDocument()
  })

  it('combina filtro de situação com a busca', async () => {
    const user = userEvent.setup()
    mockSuccess()

    renderPage()
    await user.selectOptions(screen.getByLabelText(/situação/i), 'inativo')

    expect(screen.getAllByText('Clara Lima').length).toBeGreaterThan(0)
    expect(screen.queryByText('Marcos Alves')).not.toBeInTheDocument()
    expect(screen.getByText('1 paciente encontrado')).toBeInTheDocument()
  })

  it('não dispara nova requisição ao alterar busca ou filtro de situação', async () => {
    const user = userEvent.setup()
    const refetch = mockSuccess()

    renderPage()
    await user.type(screen.getByLabelText(/buscar pacientes/i), 'clara')
    await user.selectOptions(screen.getByLabelText(/situação/i), 'inativo')

    expect(refetch).not.toHaveBeenCalled()
  })

  it('não exibe campos vazios para paciente sem e-mail e telefone', () => {
    mockSuccess([
      makePatient({
        id: 3,
        nome: 'Sem Contato',
        email: null,
        telefone: null,
      }),
    ])

    renderPage()

    expect(screen.getAllByText('Sem Contato').length).toBeGreaterThan(0)
    expect(screen.queryByText(/null/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/undefined/i)).not.toBeInTheDocument()
    expect(screen.queryByText('marcos@exemplo.com')).not.toBeInTheDocument()
    expect(screen.queryByText('(71) 99999-0001')).not.toBeInTheDocument()
  })

  it('exibe feedback explícito após cadastro ou edição', () => {
    mockSuccess()

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/patients',
            state: { patientNotice: 'Paciente cadastrado com sucesso.' },
          },
        ]}
      >
        <PatientsPage />
      </MemoryRouter>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Paciente cadastrado com sucesso.')
  })

  it('não exibe feedback ao abrir a listagem sem estado de navegação', () => {
    mockSuccess()
    renderPage()

    expect(screen.queryByText(/cadastrado com sucesso|atualizado com sucesso/i)).not.toBeInTheDocument()
  })

  it('aponta ações para as rotas planejadas de visualização e edição', () => {
    mockSuccess()
    renderPage()

    const visualizar = screen.getAllByRole('link', { name: /visualizar marcos alves/i })
    const editar = screen.getAllByRole('link', { name: /editar marcos alves/i })

    expect(visualizar[0]).toHaveAttribute('href', '/patients/1')
    expect(editar[0]).toHaveAttribute('href', '/patients/1/edit')
  })

  it('oferece a ação correta por situação nas versões desktop e mobile', () => {
    mockSuccess()
    renderPage()

    expect(screen.getAllByRole('button', { name: 'Desativar' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Reativar' })).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /excluir/i })).not.toBeInTheDocument()
  })

  it('pede confirmação e desativa somente com a situação no payload', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutateAsync = mockSituationMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    expect(confirmSpy).toHaveBeenCalledWith(
      'Desativar paciente?\n\n"Marcos Alves" será marcado como inativo. Os dados serão mantidos e continuarão disponíveis para consulta. Você poderá reativá-lo depois.',
    )
    expect(mutateAsync).toHaveBeenCalledWith({ id: 1, situacao: 'inativo' })
  })

  it('reativa paciente inativo com payload e feedback corretos', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutateAsync = mockSituationMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Reativar' })[0])

    expect(confirmSpy).toHaveBeenCalledWith(
      'Reativar paciente?\n\n"Clara Lima" voltará a ser exibido como ativo. Nenhum dado será excluído.',
    )
    expect(mutateAsync).toHaveBeenCalledWith({ id: 2, situacao: 'ativo' })
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Paciente reativado com sucesso.',
    )
  })

  it('não chama a mutação quando a confirmação é cancelada', async () => {
    const user = userEvent.setup()
    confirmSpy.mockReturnValue(false)
    mockSuccess()
    const mutateAsync = mockSituationMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    expect(mutateAsync).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('atualiza as ações e exibe feedback após desativação bem-sucedida', async () => {
    const user = userEvent.setup()
    const updated = patients.map((patient) =>
      patient.id === 1 ? { ...patient, situacao: 'inativo' as const } : patient,
    )
    mockSuccess()
    const mutateAsync = vi.fn().mockImplementation(async () => mockSuccess(updated))
    mockSituationMutation({ mutateAsync })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Paciente desativado com sucesso.',
    )
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Reativar' })).toHaveLength(4),
    )
  })

  it('mantém o filtro e remove a linha quando ela deixa de corresponder', async () => {
    const user = userEvent.setup()
    const updated = patients.map((patient) =>
      patient.id === 1 ? { ...patient, situacao: 'inativo' as const } : patient,
    )
    mockSuccess([patients[0]])
    const mutateAsync = vi.fn().mockImplementation(async () => mockSuccess(updated))
    mockSituationMutation({ mutateAsync })

    renderPage()
    await user.selectOptions(screen.getByLabelText(/situação/i), 'ativo')
    expect(screen.getAllByRole('button', { name: 'Desativar' })).toHaveLength(2)

    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    expect(
      await screen.findByText('Nenhum paciente corresponde à busca.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/situação/i)).toHaveValue('ativo')
    expect(screen.getByRole('status')).toHaveTextContent('Paciente desativado com sucesso.')
  })

  it('exibe alerta acessível e mantém a situação anterior em caso de erro', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutateAsync = vi
      .fn()
      .mockRejectedValue({ error: { code: 'NOT_FOUND', message: 'Não encontrado' } })
    mockSituationMutation({ mutateAsync })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Paciente não encontrado ou fora do seu acesso.',
    )
    expect(screen.getAllByRole('button', { name: 'Desativar' })).toHaveLength(2)
  })

  it('não exibe mensagem local de erro para falha de autenticação', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutateAsync = vi
      .fn()
      .mockRejectedValue({ error: { code: 'UNAUTHORIZED', message: 'Não autorizado' } })
    mockSituationMutation({ mutateAsync })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('mostra processamento somente na ação do paciente desativado', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledSituationMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    const pendingButtons = screen.getAllByRole('button', { name: 'Desativando...' })
    expect(pendingButtons).toHaveLength(2)
    for (const button of pendingButtons) {
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('aria-busy', 'true')
    }

    const otherButtons = screen.getAllByRole('button', { name: 'Reativar' })
    expect(otherButtons).toHaveLength(2)
    for (const button of otherButtons) {
      expect(button).toBeEnabled()
      expect(button).not.toHaveAttribute('aria-busy', 'true')
    }

    expect(screen.queryByRole('button', { name: 'Desativar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reativando...' })).not.toBeInTheDocument()

    await act(async () => mutation.resolve())
  })

  it('mostra processamento somente na ação do paciente reativado', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledSituationMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Reativar' })[0])

    const pendingButtons = screen.getAllByRole('button', { name: 'Reativando...' })
    expect(pendingButtons).toHaveLength(2)
    for (const button of pendingButtons) {
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('aria-busy', 'true')
    }

    const otherButtons = screen.getAllByRole('button', { name: 'Desativar' })
    expect(otherButtons).toHaveLength(2)
    for (const button of otherButtons) {
      expect(button).toBeEnabled()
      expect(button).not.toHaveAttribute('aria-busy', 'true')
    }

    expect(screen.queryByRole('button', { name: 'Reativar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Desativando...' })).not.toBeInTheDocument()

    await act(async () => mutation.resolve())
  })

  it('encerra o processamento após sucesso', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledSituationMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    expect(screen.getAllByRole('button', { name: 'Desativando...' })).toHaveLength(2)

    await act(async () => mutation.resolve())

    expect(screen.getByRole('status')).toHaveTextContent(
      'Paciente desativado com sucesso.',
    )
    expect(
      screen.queryByRole('button', { name: /desativando|reativando/i }),
    ).not.toBeInTheDocument()

    const buttons = [
      ...screen.getAllByRole('button', { name: 'Desativar' }),
      ...screen.getAllByRole('button', { name: 'Reativar' }),
    ]
    expect(buttons).toHaveLength(4)
    for (const button of buttons) {
      expect(button).toBeEnabled()
      expect(button).not.toHaveAttribute('aria-busy', 'true')
    }
  })

  it('encerra o processamento após erro', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledSituationMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Desativar' })[0])

    expect(screen.getAllByRole('button', { name: 'Desativando...' })).toHaveLength(2)

    await act(async () => {
      mutation.reject({ error: { code: 'NOT_FOUND', message: 'Não encontrado' } })
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Paciente não encontrado ou fora do seu acesso.',
    )
    expect(
      screen.queryByRole('button', { name: /desativando|reativando/i }),
    ).not.toBeInTheDocument()

    const buttons = [
      ...screen.getAllByRole('button', { name: 'Desativar' }),
      ...screen.getAllByRole('button', { name: 'Reativar' }),
    ]
    expect(buttons).toHaveLength(4)
    for (const button of buttons) {
      expect(button).toBeEnabled()
      expect(button).not.toHaveAttribute('aria-busy', 'true')
    }
  })

  it('impede duas mutações simultâneas pela mesma ação', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledSituationMutation({ forceIdle: true })

    renderPage()
    const button = screen.getAllByRole('button', { name: 'Desativar' })[0]

    await user.click(button)
    await user.click(button)

    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    expect(confirmSpy).toHaveBeenCalledTimes(2)

    await act(async () => mutation.resolve())
  })
})
