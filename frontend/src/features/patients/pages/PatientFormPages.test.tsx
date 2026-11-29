import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Patient, PatientUpdateInput } from '../types/patient'
import { PatientCreatePage } from './PatientCreatePage'
import { PatientEditPage } from './PatientEditPage'

const hooks = vi.hoisted(() => ({
  useCreatePatient: vi.fn(),
  useUpdatePatient: vi.fn(),
  usePatient: vi.fn(),
}))

vi.mock('../hooks/usePatientMutations', () => ({
  useCreatePatient: hooks.useCreatePatient,
  useUpdatePatient: hooks.useUpdatePatient,
}))

vi.mock('../hooks/usePatient', () => ({
  usePatient: hooks.usePatient,
}))

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 7,
    nome: 'Marina Costa',
    email: 'marina@exemplo.com',
    telefone: '(71) 99999-1234',
    data_nascimento: '1992-06-15T00:00:00.000Z',
    contato_emergencia: 'Rui Costa',
    observacoes_administrativas: 'Convênio particular',
    situacao: 'ativo',
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    ...overrides,
  }
}

function patientRoutes() {
  return [
    { path: '/patients/new', element: <PatientCreatePage /> },
    { path: '/patients/:id/edit', element: <PatientEditPage /> },
    { path: '/patients', element: <p>Lista de pacientes</p> },
  ]
}

function renderCreatePage() {
  const router = createMemoryRouter(patientRoutes(), {
    initialEntries: ['/patients/new'],
  })

  return {
    router,
    ...render(<RouterProvider router={router} />),
  }
}

function renderEditPage(path = '/patients/7/edit') {
  const router = createMemoryRouter(patientRoutes(), {
    initialEntries: [path],
  })

  return {
    router,
    ...render(<RouterProvider router={router} />),
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

function isBeforeUnloadBlocked() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe('PatientCreatePage', () => {
  let mutateAsync: ReturnType<typeof vi.fn>

  beforeEach(() => {
    mutateAsync = vi.fn()
    hooks.useCreatePatient.mockReturnValue({ mutateAsync })
  })

  it('valida campos obrigatórios e e-mail inválido sem chamar a API', async () => {
    const user = userEvent.setup()
    renderCreatePage()

    await user.click(screen.getByRole('button', { name: /cadastrar paciente/i }))
    expect(await screen.findByText('Nome deve ter ao menos 2 caracteres')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/nome/i), 'A')
    await user.type(screen.getByLabelText(/e-mail/i), 'invalido')
    await user.type(screen.getByLabelText(/data de nascimento/i), '1990-04-12')
    await user.click(screen.getByRole('button', { name: /cadastrar paciente/i }))

    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()
    expect(mutateAsync).not.toHaveBeenCalled()
  })

  it('cadastra com sucesso e volta para a listagem sem confirmação indevida', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm')
    mutateAsync.mockResolvedValue(makePatient())
    renderCreatePage()

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await user.type(screen.getByLabelText(/e-mail/i), 'ANA@EXEMPLO.COM')
    await user.type(screen.getByLabelText(/data de nascimento/i), '1990-04-12')
    await user.click(screen.getByRole('button', { name: /cadastrar paciente/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({
      nome: 'Ana Souza',
      email: 'ana@exemplo.com',
      telefone: null,
      data_nascimento: '1990-04-12',
      contato_emergencia: null,
      observacoes_administrativas: null,
    })
    expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
    expect(confirmSpy).not.toHaveBeenCalled()
  })

  it('exibe erro da API preservando os dados digitados', async () => {
    const user = userEvent.setup()
    mutateAsync.mockRejectedValue({ error: { code: 'FORBIDDEN', message: 'Negado' } })
    renderCreatePage()

    const nome = screen.getByLabelText(/nome/i)
    await user.type(nome, 'Ana Souza')
    await user.type(screen.getByLabelText(/data de nascimento/i), '1990-04-12')
    await user.click(screen.getByRole('button', { name: /cadastrar paciente/i }))

    expect(
      await screen.findByText('Você não tem permissão para salvar pacientes.'),
    ).toBeInTheDocument()
    expect(nome).toHaveValue('Ana Souza')
    expect(screen.getByLabelText(/data de nascimento/i)).toHaveValue('1990-04-12')
  })

  it('confirma descarte ao cancelar cadastro alterado', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm')

    renderCreatePage()
    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')

    confirmSpy.mockReturnValue(false)
    await user.click(screen.getByRole('button', { name: /voltar para pacientes/i }))
    expect(confirmSpy).toHaveBeenCalledWith('Descartar as alterações não salvas?')
    expect(screen.getByRole('button', { name: /cadastrar paciente/i })).toBeInTheDocument()

    confirmSpy.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: /voltar para pacientes/i }))
    expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
  })

  it('impede envio repetido enquanto a requisição está em andamento', async () => {
    const user = userEvent.setup()
    let resolveMutation: ((value: Patient) => void) | undefined
    mutateAsync.mockImplementation(
      () =>
        new Promise<Patient>((resolve) => {
          resolveMutation = resolve
        }),
    )
    renderCreatePage()

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await user.type(screen.getByLabelText(/data de nascimento/i), '1990-04-12')

    const button = screen.getByRole('button', { name: /cadastrar paciente/i })
    await user.click(button)
    await waitFor(() => expect(button).toBeDisabled())
    expect(button).toHaveAttribute('aria-busy', 'true')

    await user.click(button)
    expect(mutateAsync).toHaveBeenCalledTimes(1)

    resolveMutation?.(makePatient())
    await waitFor(() => expect(screen.getByText('Lista de pacientes')).toBeInTheDocument())
  })

  it('navega normalmente quando não há alterações não salvas', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
    const { router } = renderCreatePage()

    await act(async () => {
      await router.navigate('/patients')
    })

    expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/patients')
    expect(confirmSpy).not.toHaveBeenCalled()
  })

  it('protege o recarregamento com beforeunload quando há alterações não salvas', async () => {
    const user = userEvent.setup()
    renderCreatePage()

    expect(isBeforeUnloadBlocked()).toBe(false)

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    expect(isBeforeUnloadBlocked()).toBe(true)
  })

  it('não pede confirmação ao navegar para a mesma localização', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm')
    const { router } = renderCreatePage()

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await act(async () => {
      await router.navigate('/patients/new')
    })

    expect(confirmSpy).not.toHaveBeenCalled()
    expect(router.state.location.pathname).toBe('/patients/new')
  })

  it('pede confirmação ao tentar sair com alterações não salvas', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { router } = renderCreatePage()

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await act(async () => {
      await router.navigate('/patients')
    })

    await waitFor(() =>
      expect(confirmSpy).toHaveBeenCalledWith('Descartar as alterações não salvas?'),
    )
    expect(router.state.location.pathname).toBe('/patients/new')
  })

  it('permanece na página ao cancelar a saída', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { router } = renderCreatePage()

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(router.state.location.pathname).toBe('/patients/new')
    expect(screen.getByRole('button', { name: /cadastrar paciente/i })).toBeInTheDocument()
  })

  it('preserva os valores digitados ao cancelar a saída', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { router } = renderCreatePage()

    const nome = screen.getByLabelText(/nome/i)
    await user.type(nome, 'Ana Souza')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(nome).toBe(screen.getByLabelText(/nome/i))
    expect(nome).toHaveValue('Ana Souza')
    expect(router.state.location.pathname).toBe('/patients/new')
  })

  it('navega e descarta o formulário ao confirmar a saída', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const { router } = renderCreatePage()

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/patients')
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
  })

  it('não pede confirmação durante submissão pendente', async () => {
    const user = userEvent.setup()
    let resolveMutation: ((value: Patient) => void) | undefined
    mutateAsync.mockImplementation(
      () =>
        new Promise<Patient>((resolve) => {
          resolveMutation = resolve
        }),
    )
    const { router } = renderCreatePage()

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await user.type(screen.getByLabelText(/data de nascimento/i), '1990-04-12')

    const button = screen.getByRole('button', { name: /cadastrar paciente/i })
    await user.click(button)
    await waitFor(() => expect(button).toBeDisabled())

    const confirmSpy = vi.spyOn(window, 'confirm')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(confirmSpy).not.toHaveBeenCalled()
    expect(router.state.location.pathname).toBe('/patients')

    await act(async () => {
      resolveMutation?.(makePatient())
    })
  })

  it('preserva valores e mantém a proteção após erro na submissão', async () => {
    const user = userEvent.setup()
    mutateAsync.mockRejectedValue({ error: { code: 'FORBIDDEN', message: 'Negado' } })
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { router } = renderCreatePage()

    const nome = screen.getByLabelText(/nome/i)
    await user.type(nome, 'Ana Souza')
    await user.type(screen.getByLabelText(/data de nascimento/i), '1990-04-12')
    await user.click(screen.getByRole('button', { name: /cadastrar paciente/i }))

    expect(
      await screen.findByText('Você não tem permissão para salvar pacientes.'),
    ).toBeInTheDocument()

    await act(async () => {
      await router.navigate('/patients')
    })

    expect(router.state.location.pathname).toBe('/patients/new')
    expect(nome).toHaveValue('Ana Souza')
    expect(screen.getByLabelText(/data de nascimento/i)).toHaveValue('1990-04-12')
  })

  it('não repete a confirmação para a mesma tentativa durante re-renderização', async () => {
    const user = userEvent.setup()
    let rerenderPage: () => void = () => {}
    const { router, rerender } = renderCreatePage()
    rerenderPage = () => rerender(<RouterProvider router={router} />)

    const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => {
      rerenderPage()
      return false
    })

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(confirmSpy).toHaveBeenCalledTimes(1)
    expect(router.state.location.pathname).toBe('/patients/new')
  })
})

describe('PatientEditPage', () => {
  let mutateAsync: ReturnType<typeof vi.fn>

  beforeEach(() => {
    mutateAsync = vi.fn()
    hooks.useUpdatePatient.mockReturnValue({ mutateAsync })
  })

  function mockPatientLoaded() {
    hooks.usePatient.mockReturnValue({
      data: makePatient(),
      isPending: false,
      isError: false,
      error: null,
    })
  }

  it('exibe carregamento e preenche os campos com os dados da API', async () => {
    const user = userEvent.setup()
    hooks.usePatient.mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      error: null,
    })

    const { router } = renderEditPage()
    expect(screen.getByRole('status')).toHaveTextContent('Carregando paciente...')

    hooks.usePatient.mockReturnValue({
      data: makePatient(),
      isPending: false,
      isError: false,
      error: null,
    })
    await act(async () => {
      await router.navigate('/patients/7/edit', { replace: true })
    })

    expect(screen.getByLabelText(/nome/i)).toHaveValue('Marina Costa')
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('marina@exemplo.com')
    expect(screen.getByLabelText(/data de nascimento/i)).toHaveValue('1992-06-15')
    expect(screen.getByLabelText(/contato de emergência/i)).toHaveValue('Rui Costa')
    expect(screen.getByLabelText(/observações administrativas/i)).toHaveValue(
      'Convênio particular',
    )

    mutateAsync.mockResolvedValue(makePatient())
    await user.clear(screen.getByLabelText(/telefone/i))
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync.mock.calls[0][0].id).toBe(7)
    expect(mutateAsync.mock.calls[0][0].original.nome).toBe('Marina Costa')
    expect(mutateAsync.mock.calls[0][0].input).toEqual({
      nome: 'Marina Costa',
      email: 'marina@exemplo.com',
      telefone: null,
      data_nascimento: '1992-06-15',
      contato_emergencia: 'Rui Costa',
      observacoes_administrativas: 'Convênio particular',
    })
  })

  it('envia os dados atuais ao hook de atualização', async () => {
    const user = userEvent.setup()
    hooks.usePatient.mockReturnValue({
      data: makePatient(),
      isPending: false,
      isError: false,
      error: null,
    })
    mutateAsync.mockResolvedValue(makePatient())

    renderEditPage()

    const telefone = screen.getByLabelText(/telefone/i)
    await user.clear(telefone)
    await user.type(telefone, '(71) 88888-4321')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    const variables = mutateAsync.mock.calls[0][0] as {
      id: number
      original: Patient
      input: PatientUpdateInput
    }
    expect(variables.input).toEqual({
      nome: 'Marina Costa',
      email: 'marina@exemplo.com',
      telefone: '(71) 88888-4321',
      data_nascimento: '1992-06-15',
      contato_emergencia: 'Rui Costa',
      observacoes_administrativas: 'Convênio particular',
    })
    expect(variables.input).not.toHaveProperty('situacao')
  })

  it('recusa ID inválido sem consultar a API', () => {
    hooks.usePatient.mockReset()

    renderEditPage('/patients/abc/edit')

    expect(screen.getByRole('alert')).toHaveTextContent('Paciente inválido.')
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
    expect(hooks.usePatient).not.toHaveBeenCalled()
  })

  it('exibe mensagem de permissão quando o carregamento retorna 403', () => {
    hooks.usePatient.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      error: { error: { code: 'FORBIDDEN', message: 'Negado' } },
    })

    renderEditPage()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Você não tem permissão para visualizar este paciente.',
    )
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
  })

  it('mostra mensagem adequada quando o paciente não existe', () => {
    hooks.usePatient.mockReturnValue({
      data: undefined,
      isPending: false,
      isError: true,
      error: { error: { code: 'NOT_FOUND', message: 'Não encontrado' } },
    })

    renderEditPage()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Paciente não encontrado. Verifique se o registro ainda está disponível.',
    )
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
  })

  it('impede envio repetido durante a atualização', async () => {
    const user = userEvent.setup()
    hooks.usePatient.mockReturnValue({
      data: makePatient(),
      isPending: false,
      isError: false,
      error: null,
    })
    let resolveMutation: ((value: Patient) => void) | undefined
    mutateAsync.mockImplementation(
      () =>
        new Promise<Patient>((resolve) => {
          resolveMutation = resolve
        }),
    )

    renderEditPage()

    const nome = screen.getByLabelText(/nome/i)
    await user.clear(nome)
    await user.type(nome, 'Marina Costa Lima')

    const button = screen.getByRole('button', { name: /salvar alterações/i })
    await user.click(button)
    await waitFor(() => expect(button).toBeDisabled())

    await user.click(button)
    expect(mutateAsync).toHaveBeenCalledTimes(1)

    resolveMutation?.(makePatient())
    await waitFor(() => expect(screen.getByText('Lista de pacientes')).toBeInTheDocument())
  })

  it('atualiza com sucesso e navega sem confirmação indevida', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm')
    mockPatientLoaded()
    mutateAsync.mockResolvedValue(makePatient())
    const { router } = renderEditPage()

    const nome = screen.getByLabelText(/nome/i)
    await user.clear(nome)
    await user.type(nome, 'Marina Costa Lima')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/patients')
    expect(confirmSpy).not.toHaveBeenCalled()
  })

  it('bloqueia saída com alterações e preserva valores ao cancelar na edição', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    mockPatientLoaded()
    const { router } = renderEditPage()

    const nome = screen.getByLabelText(/nome/i)
    await user.clear(nome)
    await user.type(nome, 'Marina Costa Lima')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(router.state.location.pathname).toBe('/patients/7/edit')
    expect(nome).toBe(screen.getByLabelText(/nome/i))
    expect(nome).toHaveValue('Marina Costa Lima')
  })

  it('navega e descarta o formulário ao confirmar a saída na edição', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    mockPatientLoaded()
    const { router } = renderEditPage()

    await user.clear(screen.getByLabelText(/nome/i))
    await user.type(screen.getByLabelText(/nome/i), 'Marina Costa Lima')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/patients')
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
  })

  it('não pede confirmação durante atualização pendente', async () => {
    const user = userEvent.setup()
    let resolveMutation: ((value: Patient) => void) | undefined
    mutateAsync.mockImplementation(
      () =>
        new Promise<Patient>((resolve) => {
          resolveMutation = resolve
        }),
    )
    mockPatientLoaded()
    const { router } = renderEditPage()

    await user.clear(screen.getByLabelText(/nome/i))
    await user.type(screen.getByLabelText(/nome/i), 'Marina Costa Lima')

    const button = screen.getByRole('button', { name: /salvar alterações/i })
    await user.click(button)
    await waitFor(() => expect(button).toBeDisabled())

    const confirmSpy = vi.spyOn(window, 'confirm')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(confirmSpy).not.toHaveBeenCalled()
    expect(router.state.location.pathname).toBe('/patients')

    await act(async () => {
      resolveMutation?.(makePatient())
    })
  })

  it('mantém a proteção e os valores após erro na atualização', async () => {
    const user = userEvent.setup()
    mutateAsync.mockRejectedValue({ error: { code: 'FORBIDDEN', message: 'Negado' } })
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    mockPatientLoaded()
    const { router } = renderEditPage()

    const nome = screen.getByLabelText(/nome/i)
    await user.clear(nome)
    await user.type(nome, 'Marina Costa Lima')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()

    await act(async () => {
      await router.navigate('/patients')
    })

    expect(router.state.location.pathname).toBe('/patients/7/edit')
    expect(nome).toHaveValue('Marina Costa Lima')
  })

  it('não repete a confirmação na edição durante re-renderização', async () => {
    const user = userEvent.setup()
    let rerenderPage: () => void = () => {}
    mockPatientLoaded()
    const { router, rerender } = renderEditPage()
    rerenderPage = () => rerender(<RouterProvider router={router} />)

    const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => {
      rerenderPage()
      return false
    })

    await user.clear(screen.getByLabelText(/nome/i))
    await user.type(screen.getByLabelText(/nome/i), 'Marina Costa Lima')
    await act(async () => {
      await router.navigate('/patients')
    })

    expect(confirmSpy).toHaveBeenCalledTimes(1)
    expect(router.state.location.pathname).toBe('/patients/7/edit')
  })
})
