import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Patient } from '../types/patient'
import { PatientDetailsPage } from './PatientDetailsPage'

const hooks = vi.hoisted(() => ({
  usePatient: vi.fn(),
  useUpdatePatientSituation: vi.fn(),
}))

vi.mock('../hooks/usePatient', () => ({ usePatient: hooks.usePatient }))
vi.mock('../hooks/usePatientMutations', () => ({
  useUpdatePatientSituation: hooks.useUpdatePatientSituation,
}))

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 7,
    nome: 'Marina Costa',
    email: 'marina@exemplo.com',
    telefone: '(71) 99999-1234',
    data_nascimento: '1992-06-15T00:00:00.000Z',
    contato_emergencia: 'Rui Costa',
    observacoes_administrativas: 'Convênio particular\nSegunda linha',
    situacao: 'ativo',
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-30T09:30:00.000Z',
    ...overrides,
  }
}

function renderDetailsPage(path = '/patients/7') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/patients/:id" element={<PatientDetailsPage />} />
        <Route path="/patients" element={<p>Lista de pacientes</p>} />
        <Route path="/patients/:id/edit" element={<p>Formulário de edição</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

function mockLoadedPatient(overrides: Partial<Patient> = {}) {
  hooks.usePatient.mockReturnValue({
    data: makePatient(overrides),
    isPending: false,
    isError: false,
    error: null,
    isFetching: false,
    refetch: vi.fn(),
  })
}

function mockLoadError(code: string, isFetching = false) {
  const refetch = vi.fn()
  hooks.usePatient.mockReturnValue({
    data: undefined,
    isPending: false,
    isError: true,
    error: { error: { code, message: 'Falha na requisição' } },
    isFetching,
    refetch,
  })
  return refetch
}

function mockSituationMutation(
  options: { mutateAsync?: ReturnType<typeof vi.fn>; isPending?: boolean } = {},
) {
  const mutateAsync = options.mutateAsync ?? vi.fn().mockResolvedValue(undefined)
  hooks.useUpdatePatientSituation.mockReturnValue({
    mutateAsync,
    isPending: options.isPending ?? false,
    isError: false,
    error: null,
  })
  return mutateAsync
}

let confirmSpy: ReturnType<typeof vi.spyOn>

describe('PatientDetailsPage', () => {
  beforeEach(() => {
    hooks.usePatient.mockReset()
    hooks.useUpdatePatientSituation.mockReset()
    mockSituationMutation()
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    confirmSpy.mockRestore()
  })

  it('exibe os dez campos reais do paciente com datas formatadas em UTC', () => {
    mockLoadedPatient()

    renderDetailsPage()

    expect(screen.getAllByText('Marina Costa').length).toBeGreaterThan(0)
    expect(screen.getByText('Registro nº 7')).toBeInTheDocument()
    expect(screen.getAllByText('Ativo').length).toBeGreaterThan(0)
    expect(screen.getByText('15/06/1992')).toBeInTheDocument()
    expect(screen.getByText('marina@exemplo.com')).toBeInTheDocument()
    expect(screen.getByText('(71) 99999-1234')).toBeInTheDocument()
    expect(screen.getByText('Rui Costa')).toBeInTheDocument()
    expect(screen.getByText('Convênio particular Segunda linha')).toHaveClass('whitespace-pre-line')
    expect(screen.getByText('29/11/2026 12:00')).toBeInTheDocument()
    expect(screen.getByText('30/11/2026 09:30')).toBeInTheDocument()
    expect(hooks.usePatient).toHaveBeenCalledWith(7)
  })

  it('exibe texto amigável para campos opcionais nulos', () => {
    mockLoadedPatient({
      email: null,
      telefone: null,
      contato_emergencia: null,
      observacoes_administrativas: null,
    })

    renderDetailsPage()

    expect(screen.getAllByText('Não informado')).toHaveLength(3)
    expect(
      screen.getByText('Nenhuma observação administrativa registrada.'),
    ).toBeInTheDocument()
  })

  it('exibe a situação inativa sem impedir a visualização', () => {
    mockLoadedPatient({ situacao: 'inativo' })

    renderDetailsPage()

    expect(screen.getAllByText('Inativo').length).toBeGreaterThan(0)
    expect(screen.queryByText('Ativo')).not.toBeInTheDocument()
    expect(screen.getAllByText('Marina Costa').length).toBeGreaterThan(0)
  })

  it('exibe estado de carregamento acessível', () => {
    hooks.usePatient.mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      error: null,
      isFetching: true,
      refetch: vi.fn(),
    })

    renderDetailsPage()

    expect(screen.getByRole('status')).toHaveTextContent('Carregando paciente...')
  })

  it.each(['abc', '0', '-1', '1.5'])(
    'recusa o ID inválido %s sem consultar a API',
    (id) => {
      renderDetailsPage(`/patients/${id}`)

      expect(screen.getByRole('alert')).toHaveTextContent('Paciente inválido.')
      expect(screen.queryByRole('link', { name: /editar paciente/i })).not.toBeInTheDocument()
      expect(hooks.usePatient).not.toHaveBeenCalled()
    },
  )

  it('exibe mensagem de paciente não encontrado sem opção de retry', () => {
    mockLoadError('NOT_FOUND')

    renderDetailsPage()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Paciente não encontrado. Verifique se o registro ainda está disponível.',
    )
    expect(
      screen.queryByRole('button', { name: /tentar novamente/i }),
    ).not.toBeInTheDocument()
  })

  it('exibe mensagem de acesso negado sem opção de retry', () => {
    mockLoadError('FORBIDDEN')

    renderDetailsPage()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Você não tem permissão para visualizar este paciente.',
    )
    expect(
      screen.queryByRole('button', { name: /tentar novamente/i }),
    ).not.toBeInTheDocument()
  })

  it('oferece retry para erro de rede', async () => {
    const user = userEvent.setup()
    const refetch = mockLoadError('NETWORK_ERROR')

    renderDetailsPage()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível conectar ao servidor. Tente novamente.',
    )
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('oferece retry para erro interno', async () => {
    const user = userEvent.setup()
    const refetch = mockLoadError('INTERNAL_ERROR')

    renderDetailsPage()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'O servidor não conseguiu carregar o paciente. Tente novamente.',
    )
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('desabilita o retry enquanto a recarga está em andamento', () => {
    mockLoadError('NETWORK_ERROR', true)

    renderDetailsPage()

    const button = screen.getByRole('button', { name: /tentando/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })

  it('aponta ações de retorno e edição para as rotas corretas', () => {
    mockLoadedPatient()

    renderDetailsPage()

    expect(screen.getByRole('link', { name: /voltar para pacientes/i })).toHaveAttribute(
      'href',
      '/patients',
    )
    expect(screen.getByRole('link', { name: /editar paciente/i })).toHaveAttribute(
      'href',
      '/patients/7/edit',
    )
  })

  it('não expõe funcionalidades clínicas nem exclusão física', () => {
    mockLoadedPatient()

    renderDetailsPage()

    expect(
      screen.queryByText(/prontuário|diagnóstico|evolução|sessões|agendamentos|vínculos/i),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /excluir/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desativar' })).toBeInTheDocument()
  })

  it('exibe somente a ação correspondente à situação atual', () => {
    mockLoadedPatient()
    const { unmount } = renderDetailsPage()

    expect(screen.getByRole('button', { name: 'Desativar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /reativar/i })).not.toBeInTheDocument()
    unmount()

    mockLoadedPatient({ situacao: 'inativo' })
    renderDetailsPage()

    expect(screen.getByRole('button', { name: 'Reativar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /desativar/i })).not.toBeInTheDocument()
  })

  it('pede confirmação e envia somente a situação ao desativar', async () => {
    const user = userEvent.setup()
    mockLoadedPatient()
    const mutateAsync = mockSituationMutation()

    renderDetailsPage()
    await user.click(screen.getByRole('button', { name: 'Desativar' }))

    expect(confirmSpy).toHaveBeenCalledWith(
      'Desativar paciente?\n\n"Marina Costa" será marcado como inativo. Os dados serão mantidos e continuarão disponíveis para consulta. Você poderá reativá-lo depois.',
    )
    expect(mutateAsync).toHaveBeenCalledWith({ id: 7, situacao: 'inativo' })
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Paciente desativado com sucesso.',
    )
  })

  it('não chama a mutação quando a confirmação é cancelada', async () => {
    const user = userEvent.setup()
    confirmSpy.mockReturnValue(false)
    mockLoadedPatient()
    const mutateAsync = mockSituationMutation()

    renderDetailsPage()
    await user.click(screen.getByRole('button', { name: 'Desativar' }))

    expect(mutateAsync).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('atualiza badge e data de atualização após reativação bem-sucedida', async () => {
    const user = userEvent.setup()
    mockLoadedPatient({ situacao: 'inativo' })
    const mutateAsync = vi.fn().mockImplementation(async () => {
      mockLoadedPatient({
        situacao: 'ativo',
        atualizado_em: '2026-12-01T10:15:00.000Z',
      })
    })
    mockSituationMutation({ mutateAsync })

    renderDetailsPage()
    await user.click(screen.getByRole('button', { name: 'Reativar' }))

    expect(mutateAsync).toHaveBeenCalledWith({ id: 7, situacao: 'ativo' })
    expect(await screen.findByText('01/12/2026 10:15')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desativar' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Paciente reativado com sucesso.')
  })

  it('mantém os dados anteriores e exibe erro de permissão', async () => {
    const user = userEvent.setup()
    mockLoadedPatient()
    const mutateAsync = vi
      .fn()
      .mockRejectedValue({ error: { code: 'FORBIDDEN', message: 'Negado' } })
    mockSituationMutation({ mutateAsync })

    renderDetailsPage()
    await user.click(screen.getByRole('button', { name: 'Desativar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Você não tem permissão para alterar a situação deste paciente.',
    )
    expect(screen.getByText('30/11/2026 09:30')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desativar' })).toBeInTheDocument()
  })

  it('não exibe mensagem local de erro para falha de autenticação', async () => {
    const user = userEvent.setup()
    mockLoadedPatient()
    const mutateAsync = vi
      .fn()
      .mockRejectedValue({ error: { code: 'UNAUTHORIZED', message: 'Não autorizado' } })
    mockSituationMutation({ mutateAsync })

    renderDetailsPage()
    await user.click(screen.getByRole('button', { name: 'Desativar' }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('desabilita a ação durante a mutação', () => {
    mockLoadedPatient()
    mockSituationMutation({ isPending: true })

    renderDetailsPage()

    const button = screen.getByRole('button', { name: 'Desativando...' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })
})
