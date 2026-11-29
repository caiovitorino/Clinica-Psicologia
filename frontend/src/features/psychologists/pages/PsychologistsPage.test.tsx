import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser, Perfil } from '../../auth/types/auth'
import { userKeys } from '../../users/hooks/useUsers'
import type { User } from '../../users/types/user'
import { psychologistKeys } from '../hooks/psychologistsKeys'
import type { Psychologist, PsychologistCreateInput } from '../types/psychologist'
import type { PsychologistFormHandle } from '../components/PsychologistForm'
import { PsychologistsPage } from './PsychologistsPage'

const hooks = vi.hoisted(() => ({
  usePsychologists: vi.fn(),
  useCreatePsychologist: vi.fn(),
  useUsers: vi.fn(),
}))

const authState = vi.hoisted(() => ({ user: null as AuthUser | null }))
const panelConfig = vi.hoisted(() => ({ useReal: false }))
const panelState = vi.hoisted(() => ({ dirty: false }))
const panelHandlers = vi.hoisted(() => ({
  onSubmit: null as null | ((input: PsychologistCreateInput) => Promise<void>),
  lastError: null as unknown,
}))

const fixtures = vi.hoisted(() => ({
  createInput: {
    usuario_id: 7,
    crp: 'CRP-12345',
    area_atuacao: 'Psicologia Clínica',
  },
}))

vi.mock('../hooks/usePsychologists', () => ({
  usePsychologists: hooks.usePsychologists,
  useCreatePsychologist: hooks.useCreatePsychologist,
}))

vi.mock('../../users/hooks/useUsers', async () => {
  const actual = await vi.importActual<typeof import('../../users/hooks/useUsers')>(
    '../../users/hooks/useUsers',
  )
  return { ...actual, useUsers: hooks.useUsers }
})

vi.mock('../../auth/hooks/useAuth', () => ({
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

vi.mock('../components/PsychologistFormPanel', async () => {
  const actual = await vi.importActual<typeof import('../components/PsychologistFormPanel')>(
    '../components/PsychologistFormPanel',
  )

  return {
    PsychologistFormPanel: (props: ComponentProps<typeof actual.PsychologistFormPanel>) => {
      panelHandlers.onSubmit = props.onSubmit

      if (panelConfig.useReal) {
        return <actual.PsychologistFormPanel {...props} />
      }

      const formRef = props.formRef as { current: PsychologistFormHandle | null } | undefined
      if (formRef) {
        formRef.current = {
          requestCancel: props.onCancel,
          hasUnsavedChanges: () => panelState.dirty,
        }
      }

      return (
        <div data-testid="painel-psicologo">
          <button
            type="button"
            onClick={() => {
              void props.onSubmit(fixtures.createInput).catch((error) => {
                panelHandlers.lastError = error
              })
            }}
          >
            Confirmar criação
          </button>
          <button type="button" onClick={props.onCancel}>
            Fechar painel
          </button>
        </div>
      )
    },
  }
})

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

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    nome: 'Admin da Silva',
    email: 'admin@psicogestao.com',
    perfil_id: 1,
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    ...overrides,
  }
}

const users: User[] = [
  makeUser(),
  makeUser({
    id: 7,
    nome: 'Dra. Carla Dias',
    email: 'carla@psicogestao.com',
    perfil_id: 27,
    perfil: 'psicologo',
  }),
  makeUser({
    id: 8,
    nome: 'Dr. Bruno Lima',
    email: 'bruno@psicogestao.com',
    perfil_id: 27,
    perfil: 'psicologo',
    situacao: 'bloqueado',
  }),
]

function makePsychologist(overrides: Partial<Psychologist> = {}): Psychologist {
  return {
    id: 100,
    usuario_id: 6,
    crp: 'CRP-00001',
    area_atuacao: 'Psicologia Clínica',
    telefone: null,
    minibio: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    usuario: {
      id: 6,
      nome: 'Dra. Helena Prado',
      email: 'helena@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'inativo',
    },
    ...overrides,
  }
}

const psychologists: Psychologist[] = [
  makePsychologist(),
  makePsychologist({
    id: 101,
    usuario_id: 9,
    crp: 'CRP-98765',
    area_atuacao: 'Psicologia Escolar',
    usuario: {
      id: 9,
      nome: 'Dr. Rui Alves',
      email: 'rui@psicogestao.com',
      perfil: 'psicologo',
      situacao: 'ativo',
    },
  }),
]

const createdPsychologist = makePsychologist({
  id: 102,
  usuario_id: 7,
  crp: 'CRP-12345',
  area_atuacao: 'Psicologia Clínica',
  usuario: {
    id: 7,
    nome: 'Dra. Carla Dias',
    email: 'carla@psicogestao.com',
    perfil: 'psicologo',
    situacao: 'ativo',
  },
})

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  })
}

function seedCache(
  queryClient: QueryClient,
  userData: User[] = users,
  psychologistData: Psychologist[] = psychologists,
) {
  queryClient.setQueryData(userKeys.list(), userData)
  queryClient.setQueryData(psychologistKeys.list(), psychologistData)
}

function renderPage(options: { useRealPanel?: boolean; queryClient?: QueryClient } = {}) {
  panelConfig.useReal = options.useRealPanel ?? false
  const queryClient = options.queryClient ?? createQueryClient()
  const router = createMemoryRouter(
    [
      { path: '/psychologists', element: <PsychologistsPage /> },
      { path: '/patients', element: <p>Lista de pacientes</p> },
    ],
    { initialEntries: ['/psychologists'] },
  )

  return {
    router,
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  }
}

async function navigateToPatients(router: ReturnType<typeof createMemoryRouter>) {
  await act(async () => {
    await router.navigate('/patients')
  })
}

function expectInBothViews(text: string) {
  expect(within(screen.getByRole('table')).getAllByText(text)).toHaveLength(1)
  expect(within(screen.getByRole('list')).getAllByText(text)).toHaveLength(1)
}

function mockSuccess(data: Psychologist[] = psychologists, refetch = vi.fn()) {
  hooks.usePsychologists.mockReturnValue({
    data,
    error: null,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch,
  })
  return refetch
}

function mockMutation(mutateAsync = vi.fn().mockResolvedValue(createdPsychologist), isPending = false) {
  const mutation = { mutateAsync, isPending, isError: false, error: null }
  hooks.useCreatePsychologist.mockReturnValue(mutation)
  return mutation
}

function isBeforeUnloadBlocked() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

let confirmSpy: ReturnType<typeof vi.spyOn>

describe('PsychologistsPage', () => {
  beforeEach(() => {
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    authState.user = userFor('administrador')
    panelState.dirty = false
    panelHandlers.lastError = null

    hooks.usePsychologists.mockReset()
    hooks.useCreatePsychologist.mockReset()
    hooks.useUsers.mockReset()

    hooks.useUsers.mockReturnValue({
      data: users,
      error: null,
      isPending: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    })
    mockSuccess()
    mockMutation()
  })

  afterEach(() => {
    confirmSpy.mockRestore()
  })

  describe('listagem', () => {
    it('exibe os psicólogos independentemente da situação', () => {
      renderPage()

      expect(screen.getByRole('heading', { level: 2, name: 'Psicólogos' })).toBeInTheDocument()
      expect(screen.getByRole('table', { name: 'Psicólogos cadastrados' })).toBeInTheDocument()
      expectInBothViews('Dra. Helena Prado')
      expectInBothViews('helena@psicogestao.com')
      expectInBothViews('CRP-00001')
      expectInBothViews('Inativo')
      expectInBothViews('Dr. Rui Alves')
      expectInBothViews('Ativo')
    })

    it('exibe carregamento acessível', () => {
      hooks.usePsychologists.mockReturnValue({
        data: undefined,
        error: null,
        isPending: true,
        isError: false,
        isFetching: true,
        refetch: vi.fn(),
      })

      renderPage()

      expect(screen.getByRole('status')).toHaveTextContent('Carregando psicólogos...')
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
    })

    it('exibe erro com retry', async () => {
      const user = userEvent.setup()
      const refetch = vi.fn()
      hooks.usePsychologists.mockReturnValue({
        data: undefined,
        error: { error: { code: 'INTERNAL_ERROR', message: 'Falha no servidor' } },
        isPending: false,
        isError: true,
        isFetching: false,
        refetch,
      })

      renderPage()

      expect(screen.getByRole('alert')).toHaveTextContent(
        'O servidor não conseguiu carregar os psicólogos. Tente novamente.',
      )
      await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
      expect(refetch).toHaveBeenCalledTimes(1)
    })

    it('diferencia lista vazia de busca sem resultados', async () => {
      const user = userEvent.setup()
      mockSuccess([])
      const { unmount } = renderPage()
      expect(screen.getByText('Nenhum psicólogo cadastrado.')).toBeInTheDocument()
      unmount()

      mockSuccess()
      renderPage()
      await user.type(screen.getByLabelText(/buscar psicólogos/i), 'inexistente')
      expect(screen.getByText('Nenhum psicólogo corresponde à busca.')).toBeInTheDocument()
    })

    it('filtra localmente por nome, e-mail, CRP e área', async () => {
      const user = userEvent.setup()
      const refetch = mockSuccess()
      renderPage()

      const search = screen.getByLabelText(/buscar psicólogos/i)
      await user.type(search, 'rui@psicogestao.com')
      expect(screen.getByText('1 psicólogo encontrado')).toBeInTheDocument()
      expect(within(screen.getByRole('table')).getByText('Dr. Rui Alves')).toBeInTheDocument()
      expect(
        within(screen.getByRole('table')).queryByText('Dra. Helena Prado'),
      ).not.toBeInTheDocument()

      await user.clear(search)
      await user.type(search, 'CRP-00001')
      expect(within(screen.getByRole('table')).getByText('Dra. Helena Prado')).toBeInTheDocument()

      await user.clear(search)
      await user.type(search, 'psicologia escolar')
      expect(within(screen.getByRole('table')).getByText('Dr. Rui Alves')).toBeInTheDocument()
      expect(refetch).not.toHaveBeenCalled()
    })
  })

  describe('permissões', () => {
    it('oculta a ação de escrita para atendente', () => {
      authState.user = userFor('atendente')
      renderPage()

      expect(screen.getByRole('table', { name: 'Psicólogos cadastrados' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /novo psicólogo/i })).not.toBeInTheDocument()
    })

    it('permite administrador abrir e fechar o painel', async () => {
      const user = userEvent.setup()
      renderPage()

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      expect(screen.getByTestId('painel-psicologo')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /novo psicólogo/i })).toBeDisabled()

      await user.click(screen.getByRole('button', { name: /fechar painel/i }))
      expect(screen.queryByTestId('painel-psicologo')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /novo psicólogo/i })).toBeEnabled()
    })
  })

  describe('cadastro', () => {
    it('envia o payload validado uma única vez e exibe confirmação', async () => {
      const user = userEvent.setup()
      const queryClient = createQueryClient()
      seedCache(queryClient)
      const mutateAsync = vi.fn().mockResolvedValue(createdPsychologist)
      mockMutation(mutateAsync)
      renderPage({ queryClient })

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      const confirmButton = screen.getByRole('button', { name: 'Confirmar criação' })
      await user.click(confirmButton)
      await user.click(confirmButton)

      await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
      expect(mutateAsync).toHaveBeenCalledWith(fixtures.createInput)
      expect(await screen.findByText('Psicólogo "Dra. Carla Dias" cadastrado com sucesso.')).toBeInTheDocument()
      expect(screen.queryByTestId('painel-psicologo')).not.toBeInTheDocument()
    })

    it('revalida o cache no submit e bloqueia usuário já vinculado', async () => {
      const user = userEvent.setup()
      const queryClient = createQueryClient()
      const linkedPsychologist = makePsychologist({ id: 200, usuario_id: 7 })
      seedCache(queryClient, users, [...psychologists, linkedPsychologist])
      const mutateAsync = vi.fn().mockResolvedValue(createdPsychologist)
      mockMutation(mutateAsync)
      renderPage({ queryClient })

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))

      await waitFor(() => expect(panelHandlers.lastError).toBeTruthy())
      expect(panelHandlers.lastError).toEqual(
        new Error('O usuário selecionado não está mais disponível. Escolha outro usuário.'),
      )
      expect(mutateAsync).not.toHaveBeenCalled()
      expect(screen.getByTestId('painel-psicologo')).toBeInTheDocument()
    })

    it('preserva o painel e exibe mensagem de conflito do backend', async () => {
      const user = userEvent.setup()
      const queryClient = createQueryClient()
      seedCache(queryClient)
      const mutateAsync = vi.fn().mockRejectedValue({
        error: { code: 'CONFLICT', message: 'CRP já cadastrado' },
      })
      mockMutation(mutateAsync)
      renderPage({ useRealPanel: true, queryClient })

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      const crpInput = await screen.findByLabelText(/^crp/i)
      await user.selectOptions(screen.getByLabelText(/usuário/i), '7')
      await user.type(crpInput, 'CRP-12345')
      await user.type(screen.getByLabelText(/área de atuação/i), 'Psicologia Clínica')
      await user.click(screen.getByRole('button', { name: /cadastrar psicólogo/i }))

      expect(await screen.findByText('CRP já cadastrado')).toBeInTheDocument()
      expect(screen.getByLabelText(/^crp/i)).toHaveValue('CRP-12345')
      expect(screen.getByRole('button', { name: /novo psicólogo/i })).toBeDisabled()
    })
  })

  describe('proteção contra navegação com alterações não salvas', () => {
    it('navega normalmente com o painel fechado', async () => {
      const { router } = renderPage()

      await navigateToPatients(router)

      expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
      expect(confirmSpy).not.toHaveBeenCalled()
    })

    it('navega normalmente com o painel aberto e o formulário limpo', async () => {
      const user = userEvent.setup()
      const { router } = renderPage()

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      await navigateToPatients(router)

      expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
      expect(confirmSpy).not.toHaveBeenCalled()
    })

    it('não pede confirmação ao navegar para a mesma localização com o painel alterado', async () => {
      const user = userEvent.setup()
      const { router } = renderPage()

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      panelState.dirty = true

      await act(async () => {
        await router.navigate('/psychologists')
      })

      expect(confirmSpy).not.toHaveBeenCalled()
      expect(router.state.location.pathname).toBe('/psychologists')
      expect(screen.getByTestId('painel-psicologo')).toBeInTheDocument()
    })

    it('bloqueia a navegação quando há alterações não salvas e confirma o descarte', async () => {
      const user = userEvent.setup()
      confirmSpy.mockReturnValue(false)
      const { router } = renderPage()

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      panelState.dirty = true
      await navigateToPatients(router)

      expect(confirmSpy).toHaveBeenCalledWith('Descartar as alterações não salvas?')
      expect(router.state.location.pathname).toBe('/psychologists')
      expect(screen.getByTestId('painel-psicologo')).toBeInTheDocument()

      confirmSpy.mockReturnValue(true)
      await act(async () => {
        await router.navigate('/patients')
      })

      expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
    })

    it('protege recarregamento com beforeunload quando o painel tem alterações', async () => {
      const user = userEvent.setup()
      const queryClient = createQueryClient()
      seedCache(queryClient)
      renderPage({ useRealPanel: true, queryClient })

      expect(isBeforeUnloadBlocked()).toBe(false)
      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      await user.type(await screen.findByLabelText(/^crp/i), 'CRP-12345')
      expect(isBeforeUnloadBlocked()).toBe(true)
    })

    it('libera a navegação após salvar com sucesso', async () => {
      const user = userEvent.setup()
      const queryClient = createQueryClient()
      seedCache(queryClient)
      const { router } = renderPage({ queryClient })

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      panelState.dirty = true
      await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))

      await waitFor(() =>
        expect(screen.queryByTestId('painel-psicologo')).not.toBeInTheDocument(),
      )
      await navigateToPatients(router)

      expect(router.state.location.pathname).toBe('/patients')
      expect(confirmSpy).not.toHaveBeenCalled()
    })

    it('não pede confirmação durante submissão pendente', async () => {
      const user = userEvent.setup()
      let resolveMutation: (() => void) | undefined
      const mutateAsync = vi.fn(
        () =>
          new Promise<Psychologist>((resolve) => {
            resolveMutation = () => resolve(createdPsychologist)
          }),
      )
      mockMutation(mutateAsync, false)
      const queryClient = createQueryClient()
      seedCache(queryClient)
      const { router } = renderPage({ queryClient })

      await user.click(screen.getByRole('button', { name: /novo psicólogo/i }))
      panelState.dirty = true
      await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))
      expect(mutateAsync).toHaveBeenCalledTimes(1)

      await navigateToPatients(router)

      expect(router.state.location.pathname).toBe('/patients')
      expect(confirmSpy).not.toHaveBeenCalled()

      await act(async () => {
        resolveMutation?.()
      })
    })
  })
})
