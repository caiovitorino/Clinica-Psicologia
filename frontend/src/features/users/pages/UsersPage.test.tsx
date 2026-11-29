import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser, Perfil } from '../../auth/types/auth'
import { getProfiles } from '../api/profilesApi'
import type { UserFormHandle } from '../components/UserForm'
import { profileKeys } from '../hooks/useProfiles'
import type { ProfileCatalogItem } from '../schemas/profileSchema'
import type { User, UserSituation, UserUpdateInput } from '../types/user'
import { UsersPage } from './UsersPage'

function isBeforeUnloadBlocked() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

const usersHook = vi.hoisted(() => ({
  useUsers: vi.fn(),
  useCreateUser: vi.fn(),
  useUpdateUser: vi.fn(),
}))

const fixtures = vi.hoisted(() => ({
  createInput: {
    nome: 'Carla Dias',
    email: 'carla@psicogestao.com',
    perfil_id: 27,
    senha: 'Senha@123',
  },
  editInput: {
    nome: 'Diana Costa',
    email: 'diana@psicogestao.com',
    perfil_id: 27,
  },
}))

const panelHandlers = vi.hoisted(() => ({
  onSubmit: null as null | ((input: unknown) => Promise<void>),
}))

const panelConfig = vi.hoisted(() => ({ useReal: false }))
const panelState = vi.hoisted(() => ({ dirty: false }))

const tableHandlers = vi.hoisted(() => ({
  onSituationChange: null as null | ((
    user: User,
    targetSituacao: UserSituation,
  ) => void | Promise<void>),
}))

vi.mock('../hooks/useUsers', () => ({
  useUsers: usersHook.useUsers,
}))

vi.mock('../hooks/useUserMutations', () => ({
  useCreateUser: usersHook.useCreateUser,
  useUpdateUser: usersHook.useUpdateUser,
}))

vi.mock('../api/profilesApi', () => ({
  getProfiles: vi.fn(),
}))

vi.mock('../components/UserFormPanel', async () => {
  const actual = await vi.importActual<typeof import('../components/UserFormPanel')>(
    '../components/UserFormPanel',
  )

  return {
    UserFormPanel: (props: ComponentProps<typeof actual.UserFormPanel>) => {
      panelHandlers.onSubmit = props.onSubmit as (input: unknown) => Promise<void>

      if (panelConfig.useReal) {
        return <actual.UserFormPanel {...props} />
      }

      const formRef = props.formRef as { current: UserFormHandle | null } | undefined
      if (formRef) {
        formRef.current = {
          requestCancel: () => {},
          hasUnsavedChanges: () => panelState.dirty,
        }
      }

      const editingUser = props.mode === 'edit' ? props.user : undefined

      return (
        <div data-testid="painel-usuario" data-mode={props.mode}>
          <span>{props.submitLabel}</span>
          {editingUser && (
            <div data-testid="dados-edicao">
              <span data-testid="usuario-id">{editingUser.id}</span>
              <span data-testid="usuario-nome">{editingUser.nome}</span>
              <span data-testid="usuario-email">{editingUser.email}</span>
              <span data-testid="usuario-perfil-id">{editingUser.perfil_id}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              void props
                .onSubmit(props.mode === 'edit' ? fixtures.editInput : fixtures.createInput)
                .catch(() => {})
            }}
          >
            {props.mode === 'edit' ? 'Confirmar edição' : 'Confirmar criação'}
          </button>
          <button type="button" onClick={props.onCancel}>
            Fechar painel
          </button>
        </div>
      )
    },
  }
})

vi.mock('../components/UserTable', async () => {
  const actual = await vi.importActual<typeof import('../components/UserTable')>(
    '../components/UserTable',
  )

  return {
    UserTable: (props: ComponentProps<typeof actual.UserTable>) => {
      tableHandlers.onSituationChange = props.onSituationChange ?? null
      return <actual.UserTable {...props} />
    },
  }
})

const authState = vi.hoisted(() => ({ user: null as AuthUser | null }))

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

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil_id: 1,
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: '2026-11-28T12:34:00.000Z',
    criado_em: '2026-11-28T12:00:00.000Z',
    atualizado_em: '2026-11-28T12:00:00.000Z',
    ...overrides,
  }
}

const users: User[] = [
  makeUser(),
  makeUser({
    id: 2,
    nome: 'Bruno Lima',
    email: 'bruno@psicogestao.com',
    perfil_id: 3,
    perfil: 'atendente',
    situacao: 'inativo',
    ultimo_login: null,
  }),
  makeUser({
    id: 3,
    nome: 'Clara Alves',
    email: 'clara@psicogestao.com',
    perfil_id: 2,
    perfil: 'psicologo',
    situacao: 'bloqueado',
    ultimo_login: null,
  }),
]

const editedUser: User = makeUser({
  id: 8,
  nome: 'Diana Costa',
  email: 'diana@psicogestao.com',
  perfil_id: 27,
  perfil: 'psicologo',
  situacao: 'ativo',
  ultimo_login: null,
})

const editUsers: User[] = [editedUser]

const updatedUser: User = {
  ...editedUser,
  nome: 'Diana Costa Atualizada',
  atualizado_em: '2026-11-29T13:00:00.000Z',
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

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  })
}

const profileCatalogFixture: ProfileCatalogItem[] = [
  { id: 27, nome: 'psicologo', descricao: null },
  { id: 11, nome: 'administrador', descricao: null },
]

function seedProfileCatalog(
  queryClient: QueryClient,
  profiles: ProfileCatalogItem[] = profileCatalogFixture,
) {
  queryClient.setQueryData(profileKeys.list(), profiles)
}

function renderPage(options: { useRealPanel?: boolean; queryClient?: QueryClient } = {}) {
  panelConfig.useReal = options.useRealPanel ?? false
  const queryClient = options.queryClient ?? createQueryClient()
  const router = createMemoryRouter(
    [
      { path: '/users', element: <UsersPage /> },
      { path: '/patients', element: <p>Lista de pacientes</p> },
    ],
    { initialEntries: ['/users'] },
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

function mockSuccess(data: User[] = users, refetch = vi.fn()) {
  usersHook.useUsers.mockReturnValue({
    data,
    error: null,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch,
  })
  return refetch
}

type MutationStub = {
  mutateAsync: ReturnType<typeof vi.fn>
  isPending: boolean
  isError: boolean
  error: null
}

function makeMutationStub(
  mutateAsync: ReturnType<typeof vi.fn> = vi.fn().mockResolvedValue(undefined),
  isPending: () => boolean = () => false,
): MutationStub {
  return {
    mutateAsync,
    get isPending() {
      return isPending()
    },
    isError: false,
    error: null,
  }
}

function installUpdateMutations(situation: MutationStub, edit: MutationStub) {
  let callIndex = 0
  usersHook.useUpdateUser.mockImplementation(() => {
    const stub = callIndex % 2 === 0 ? situation : edit
    callIndex += 1
    return stub
  })
}

function mockUpdateMutation(
  options: { mutateAsync?: ReturnType<typeof vi.fn>; isPending?: boolean } = {},
) {
  const mutateAsync = options.mutateAsync ?? vi.fn().mockResolvedValue(undefined)
  const isPending = options.isPending ?? false

  installUpdateMutations(
    makeMutationStub(mutateAsync, () => isPending),
    makeMutationStub(),
  )

  return mutateAsync
}

const createdUser: User = {
  id: 9,
  nome: 'Carla Dias',
  email: 'carla@psicogestao.com',
  perfil_id: 27,
  perfil: 'psicologo',
  situacao: 'ativo',
  ultimo_login: null,
  criado_em: '2026-11-29T12:00:00.000Z',
  atualizado_em: '2026-11-29T12:00:00.000Z',
}

function mockCreateMutation(
  options: { mutateAsync?: ReturnType<typeof vi.fn>; isPending?: boolean } = {},
) {
  const mutateAsync =
    options.mutateAsync ?? vi.fn().mockResolvedValue(createdUser)
  usersHook.useCreateUser.mockReturnValue({
    mutateAsync,
    isPending: options.isPending ?? false,
    isError: false,
    error: null,
  })
  return mutateAsync
}

function mockControlledCreateMutation(options: { forceIdle?: boolean } = {}) {
  let pending = false
  let resolveMutation: (user: User) => void = () => {}
  let rejectMutation: (reason?: unknown) => void = () => {}

  const mutateAsync = vi.fn().mockImplementation(
    () =>
      new Promise<User>((resolve, reject) => {
        pending = true
        resolveMutation = (user) => {
          pending = false
          resolve(user)
        }
        rejectMutation = (reason) => {
          pending = false
          reject(reason)
        }
      }),
  )

  usersHook.useCreateUser.mockImplementation(() => ({
    mutateAsync,
    isPending: options.forceIdle ? false : pending,
    isError: false,
    error: null,
  }))

  return {
    mutateAsync,
    resolve: (user: User = createdUser) => resolveMutation(user),
    reject: (reason?: unknown) => rejectMutation(reason),
  }
}

function mockControlledUpdateMutation(options: { forceIdle?: boolean } = {}) {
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

  const situationStub = makeMutationStub(mutateAsync, () =>
    options.forceIdle ? false : pending,
  )
  installUpdateMutations(situationStub, makeMutationStub())

  return {
    mutateAsync,
    situationStub,
    resolve: () => resolveMutation(),
    reject: (reason?: unknown) => rejectMutation(reason),
  }
}

function mockControlledEditMutation(options: { forceIdle?: boolean } = {}) {
  let pending = false
  let resolveMutation: (user: User) => void = () => {}
  let rejectMutation: (reason?: unknown) => void = () => {}

  const mutateAsync = vi.fn().mockImplementation(
    (_variables: { id: number; input: UserUpdateInput }) =>
      new Promise<User>((resolve, reject) => {
        pending = true
        resolveMutation = (user) => {
          pending = false
          resolve(user)
        }
        rejectMutation = (reason) => {
          pending = false
          reject(reason)
        }
      }),
  )

  const editStub = makeMutationStub(mutateAsync, () =>
    options.forceIdle ? false : pending,
  )
  installUpdateMutations(makeMutationStub(), editStub)

  return {
    mutateAsync,
    editStub,
    resolve: (user: User = updatedUser) => resolveMutation(user),
    reject: (reason?: unknown) => rejectMutation(reason),
  }
}

let confirmSpy: ReturnType<typeof vi.spyOn>

describe('UsersPage', () => {
  beforeEach(() => {
    usersHook.useUsers.mockReset()
    usersHook.useCreateUser.mockReset()
    usersHook.useUpdateUser.mockReset()
    vi.mocked(getProfiles).mockReset()
    authState.user = userFor('administrador')
    panelConfig.useReal = false
    panelState.dirty = false
    panelHandlers.onSubmit = null
    tableHandlers.onSituationChange = null
    mockCreateMutation()
    mockUpdateMutation()
    confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    confirmSpy.mockRestore()
    panelConfig.useReal = false
    panelState.dirty = false
  })

  it('exibe indicador de carregamento inicial', () => {
    usersHook.useUsers.mockReturnValue({
      data: undefined,
      error: null,
      isPending: true,
      isError: false,
      isFetching: true,
      refetch: vi.fn(),
    })

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent('Carregando usuários...')
    expect(screen.queryByText(/usuários encontrados/i)).not.toBeInTheDocument()
  })

  it('exibe erro amigável de listagem com opção de tentar novamente', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()

    usersHook.useUsers.mockReturnValue({
      data: undefined,
      error: { error: { code: 'FORBIDDEN', message: 'Negado' } },
      isPending: false,
      isError: true,
      isFetching: false,
      refetch,
    })

    renderPage()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Você não tem permissão para realizar esta ação.',
    )
    expect(screen.queryByText(/usuários encontrados/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('desabilita nova tentativa enquanto recarrega', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()

    usersHook.useUsers.mockReturnValue({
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
    expect(button).toHaveAttribute('aria-disabled', 'true')

    await user.click(button)
    expect(refetch).not.toHaveBeenCalled()
  })

  it('diferencia lista vazia de busca sem resultados', async () => {
    const user = userEvent.setup()

    mockSuccess([])
    const { unmount } = renderPage()
    expect(screen.getByText('Nenhum usuário cadastrado.')).toBeInTheDocument()
    unmount()

    mockSuccess(users)
    renderPage()
    await user.type(screen.getByLabelText(/buscar usuários/i), 'inexistente')
    expect(screen.getByText('Nenhum usuário corresponde à busca.')).toBeInTheDocument()
    expect(screen.queryByText('Nenhum usuário cadastrado.')).not.toBeInTheDocument()
  })

  it('renderiza os usuários com perfil, situação e último acesso', () => {
    mockSuccess()

    renderPage()

    expectInBothViews('Ana Souza')
    expectInBothViews('ana@psicogestao.com')
    expectInBothViews('Bruno Lima')
    expectInBothViews('Clara Alves')
    expectInBothViews('Administrador')
    expectInBothViews('Atendente')
    expectInBothViews('Psicólogo')
    expectInBothViews('Ativo')
    expectInBothViews('Inativo')
    expectInBothViews('Bloqueado')
    expectInBothViews('28/11/2026 12:34')
    expect(screen.getAllByText('—')).toHaveLength(4)
    expect(screen.getByText('3 usuários encontrados')).toBeInTheDocument()
  })

  it('filtra por perfil sem gerar nova requisição', async () => {
    const user = userEvent.setup()
    mockSuccess()

    renderPage()
    await user.selectOptions(screen.getByLabelText('Perfil'), 'atendente')

    expect(screen.getAllByText('Bruno Lima')).toHaveLength(2)
    expect(screen.queryByText('Ana Souza')).not.toBeInTheDocument()
    expect(screen.queryByText('Clara Alves')).not.toBeInTheDocument()
    expect(screen.getByText('1 usuário encontrado')).toBeInTheDocument()
    expect(usersHook.useUsers).toHaveBeenCalled()
    expect(usersHook.useUsers.mock.calls.every((args) => args.length === 0)).toBe(true)
  })

  it('filtra por situação', async () => {
    const user = userEvent.setup()
    mockSuccess()

    renderPage()
    await user.selectOptions(screen.getByLabelText('Situação'), 'bloqueado')

    expect(screen.getAllByText('Clara Alves')).toHaveLength(2)
    expect(screen.queryByText('Ana Souza')).not.toBeInTheDocument()
    expect(screen.queryByText('Bruno Lima')).not.toBeInTheDocument()
    expect(screen.getByText('1 usuário encontrado')).toBeInTheDocument()
  })

  it('busca por nome e e-mail e atualiza a contagem', async () => {
    const user = userEvent.setup()
    mockSuccess()

    renderPage()
    const search = screen.getByLabelText(/buscar usuários/i)

    await user.type(search, 'CLARA')
    expect(screen.getAllByText('Clara Alves')).toHaveLength(2)
    expect(screen.queryByText('Ana Souza')).not.toBeInTheDocument()
    expect(screen.getByText('1 usuário encontrado')).toBeInTheDocument()

    await user.clear(search)
    await user.type(search, 'bruno@')
    expect(screen.getAllByText('Bruno Lima')).toHaveLength(2)
    expect(screen.queryByText('Clara Alves')).not.toBeInTheDocument()
    expect(screen.getByText('1 usuário encontrado')).toBeInTheDocument()
  })

  it('combina busca, perfil e situação nos filtros locais', async () => {
    const user = userEvent.setup()
    mockSuccess()

    renderPage()
    await user.selectOptions(screen.getByLabelText('Perfil'), 'psicologo')
    await user.selectOptions(screen.getByLabelText('Situação'), 'bloqueado')
    await user.type(screen.getByLabelText(/buscar usuários/i), 'clara')

    expect(screen.getAllByText('Clara Alves')).toHaveLength(2)
    expect(screen.getByText('1 usuário encontrado')).toBeInTheDocument()
  })

  it('mostra criação, edição e ações de situação para administrador', () => {
    mockSuccess()

    renderPage()

    expect(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Bloquear Ana Souza' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Reativar Bruno Lima' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Editar Ana Souza' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: /^Editar / })).toHaveLength(6)
    expect(screen.getByRole('button', { name: /novo usuário/i })).toBeInTheDocument()
    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()
  })

  it('oculta criação, edição e ações de escrita para atendente', () => {
    authState.user = userFor('atendente')
    mockSuccess()

    renderPage()

    expect(
      screen.queryByRole('button', { name: /inativar|bloquear|reativar|editar/i }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /novo usuário/i })).not.toBeInTheDocument()
    expect(screen.getAllByText('Ana Souza')).toHaveLength(2)
    expect(screen.getByText('3 usuários encontrados')).toBeInTheDocument()
  })

  it('envia o payload correto para cada situação de destino', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    expect(confirmSpy).toHaveBeenCalledWith(
      expect.stringContaining('Alterar situação de "Ana Souza"?'),
    )
    expect(confirmSpy).toHaveBeenCalledWith(
      expect.stringContaining('O usuário será marcado como inativo.'),
    )
    expect(mutateAsync).toHaveBeenCalledWith({ id: 1, input: { situacao: 'inativo' } })

    await user.click(screen.getAllByRole('button', { name: 'Bloquear Ana Souza' })[0])
    expect(mutateAsync).toHaveBeenLastCalledWith({ id: 1, input: { situacao: 'bloqueado' } })

    await user.click(screen.getAllByRole('button', { name: 'Reativar Bruno Lima' })[0])
    expect(mutateAsync).toHaveBeenLastCalledWith({ id: 2, input: { situacao: 'ativo' } })
    expect(mutateAsync).toHaveBeenCalledTimes(3)
  })

  it('não chama a mutação quando a confirmação é cancelada', async () => {
    const user = userEvent.setup()
    confirmSpy.mockReturnValue(false)
    mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])

    expect(mutateAsync).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('remove todas as ações durante a mutation e identifica a operação em andamento', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])

    expect(screen.getByRole('status')).toHaveTextContent(
      'Alterando situação de "Ana Souza"...',
    )
    expect(
      screen.queryByRole('button', { name: /inativar|bloquear|reativar/i }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect(confirmSpy).toHaveBeenCalledTimes(1)

    await act(async () => mutation.resolve())

    expect(
      screen.queryByText('Alterando situação de "Ana Souza"...'),
    ).not.toBeInTheDocument()
    const actions = screen.getAllByRole('button', { name: /inativar|bloquear|reativar/i })
    expect(actions).toHaveLength(8)
    actions.forEach((button) => {
      expect(button).toBeEnabled()
      expect(button).not.toHaveAttribute('aria-busy', 'true')
    })
  })

  it('impede chamadas duplicadas pela mesma ação', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation({ forceIdle: true })

    renderPage()
    const button = screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0]

    await user.click(button)
    await user.click(button)

    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    expect(confirmSpy).toHaveBeenCalledTimes(2)

    await act(async () => mutation.resolve())
  })

  it('impede chamadas concorrentes de usuários diferentes', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation({ forceIdle: true })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    await user.click(screen.getAllByRole('button', { name: 'Reativar Bruno Lima' })[0])

    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    expect(mutation.mutateAsync).toHaveBeenCalledWith({ id: 1, input: { situacao: 'inativo' } })

    await act(async () => mutation.resolve())
  })

  it('anuncia operação pendente e bloqueio sem duplicar mensagens', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation({ forceIdle: true })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])

    expect(screen.getByRole('status')).toHaveTextContent(
      'Alterando situação de "Ana Souza"...',
    )

    const blockedButton = screen.getAllByRole('button', { name: 'Bloquear Ana Souza' })[0]
    expect(blockedButton).not.toBeDisabled()
    expect(blockedButton).toHaveAttribute('aria-busy', 'true')
    expect(blockedButton).toHaveAttribute('aria-disabled', 'true')

    await user.click(blockedButton)
    await user.click(blockedButton)

    const statuses = screen.getAllByRole('status')
    expect(statuses).toHaveLength(1)
    expect(statuses[0]).toHaveTextContent('Aguarde a conclusão da operação em andamento.')
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)

    await act(async () => mutation.resolve())

    expect(screen.queryByText('Aguarde a conclusão da operação em andamento.')).not.toBeInTheDocument()
    expect(
      screen.getByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).toBeInTheDocument()
  })

  it('bloqueia alteração de situação durante criação com feedback acessível', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const createMutation = mockControlledCreateMutation({ forceIdle: true })
    const situationMutate = vi.fn().mockResolvedValue(undefined)
    installUpdateMutations(makeMutationStub(situationMutate), makeMutationStub())
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient)

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))
    expect(createMutation.mutateAsync).toHaveBeenCalledTimes(1)

    const handler = tableHandlers.onSituationChange
    if (!handler) throw new Error('Handler de situação não capturado')

    await act(async () => {
      await handler(users[0], 'inativo')
    })

    expect(situationMutate).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Feche o painel atual antes de continuar.',
    )

    await act(async () => createMutation.resolve())
  })

  it('exibe notificação de sucesso sem refetch adicional', async () => {
    const user = userEvent.setup()
    const refetch = mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])

    expect(
      await screen.findByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    expect(mutateAsync).toHaveBeenCalledTimes(1)
    expect(refetch).not.toHaveBeenCalled()

    const actions = screen.getAllByRole('button', { name: /inativar|bloquear|reativar/i })
    expect(actions).toHaveLength(8)
    actions.forEach((button) => {
      expect(button).toBeEnabled()
      expect(button).not.toHaveAttribute('aria-busy', 'true')
    })
  })

  it('exibe notificação de erro amigável e não exibe mensagem vazia', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutateAsync = mockUpdateMutation({
      mutateAsync: vi
        .fn()
        .mockRejectedValue({ error: { code: 'NOT_FOUND', message: 'Não encontrado' } }),
    })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Usuário não encontrado. Verifique se o registro ainda está disponível.',
    )
    expect(mutateAsync).toHaveBeenCalledTimes(1)
  })

  it('não exibe alerta local para erro de autenticação', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutateAsync = mockUpdateMutation({
      mutateAsync: vi
        .fn()
        .mockRejectedValue({ error: { code: 'UNAUTHORIZED', message: 'Não autorizado' } }),
    })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('limpa o pending após falha e permite uma nova alteração', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    expect(screen.getByRole('status')).toHaveTextContent(
      'Alterando situação de "Ana Souza"...',
    )
    expect(
      screen.queryByRole('button', { name: /inativar|bloquear|reativar/i }),
    ).not.toBeInTheDocument()

    await act(async () => {
      mutation.reject({ error: { code: 'NOT_FOUND', message: 'Não encontrado' } })
    })

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(
      screen.queryByText('Alterando situação de "Ana Souza"...'),
    ).not.toBeInTheDocument()

    const buttons = [
      ...screen.getAllByRole('button', { name: 'Inativar Ana Souza' }),
      ...screen.getAllByRole('button', { name: 'Bloquear Ana Souza' }),
      ...screen.getAllByRole('button', { name: 'Reativar Bruno Lima' }),
      ...screen.getAllByRole('button', { name: 'Reativar Clara Alves' }),
    ]
    expect(buttons).toHaveLength(8)
    buttons.forEach((button) => {
      expect(button).toBeEnabled()
      expect(button).not.toHaveAttribute('aria-busy', 'true')
    })

    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(2)
    await act(async () => mutation.resolve())
  })

  it('limpa notificações antigas ao iniciar nova alteração', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    await act(async () => mutation.resolve())
    expect(
      await screen.findByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Bloquear Ana Souza' })[0])

    expect(
      screen.queryByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Alterando situação de "Ana Souza"...',
    )
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(2)
    await act(async () => mutation.resolve())
  })

  it('abre e fecha o painel de criação repassando modo e rótulo', async () => {
    const user = userEvent.setup()
    mockSuccess()

    renderPage()
    const createButton = screen.getByRole('button', { name: /novo usuário/i })
    expect(createButton).toBeEnabled()

    await user.click(createButton)

    const panel = screen.getByTestId('painel-usuario')
    expect(panel).toHaveAttribute('data-mode', 'create')
    expect(within(panel).getByText('Cadastrar usuário')).toBeInTheDocument()
    expect(createButton).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: /inativar|bloquear|reativar/i }),
    ).not.toBeInTheDocument()

    await user.click(within(panel).getByRole('button', { name: 'Fechar painel' }))

    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /novo usuário/i })).toBeEnabled()
    expect(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })).toHaveLength(2)
  })

  it('limpa notificações anteriores ao abrir o painel de criação', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    await act(async () => mutation.resolve())
    expect(
      await screen.findByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /novo usuário/i }))

    expect(
      screen.queryByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).not.toBeInTheDocument()
    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
  })

  it('limpa alerta anterior ao abrir o painel de criação', async () => {
    const user = userEvent.setup()
    mockSuccess()
    mockUpdateMutation({
      mutateAsync: vi
        .fn()
        .mockRejectedValue({ error: { code: 'NOT_FOUND', message: 'Não encontrado' } }),
    })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    expect(await screen.findByRole('alert')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /novo usuário/i }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
  })

  it('envia o payload exato de criação e fecha somente após o sucesso', async () => {
    const user = userEvent.setup()
    const refetch = mockSuccess()
    const mutation = mockControlledCreateMutation()
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient)

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))

    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    expect(mutation.mutateAsync).toHaveBeenCalledWith(fixtures.createInput)
    expect(Object.keys(mutation.mutateAsync.mock.calls[0][0])).toEqual([
      'nome',
      'email',
      'perfil_id',
      'senha',
    ])
    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
    expect(screen.queryByText(/criado com sucesso/i)).not.toBeInTheDocument()
    expect(refetch).not.toHaveBeenCalled()

    await act(async () => mutation.resolve())

    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()
    const success = screen.getByText('Usuário "Carla Dias" criado com sucesso.')
    expect(success).toBeInTheDocument()
    expect(success.closest('[role="status"]')).toHaveAttribute('aria-live', 'polite')
    expect(refetch).not.toHaveBeenCalled()
  })

  it('mantém o painel aberto e não exibe sucesso quando a criação falha', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutateAsync = mockCreateMutation({
      mutateAsync: vi
        .fn()
        .mockRejectedValue({ error: { code: 'CONFLICT', message: 'E-mail já cadastrado' } }),
    })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient)

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
    expect(screen.queryByText(/criado com sucesso/i)).not.toBeInTheDocument()
  })

  it('bloqueia edição e ações de situação enquanto o painel está aberto ou a criação está pendente', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledCreateMutation({ forceIdle: true })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient)

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    expect(
      screen.queryByRole('button', { name: /inativar|bloquear|reativar|editar/i }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /inativar|bloquear|reativar|editar/i }),
    ).not.toBeInTheDocument()

    await act(async () => mutation.resolve())
    expect(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Editar Ana Souza' })).toHaveLength(2)
  })

  it('impede abertura da criação durante mutation de situação', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])

    const createButton = screen.getByRole('button', { name: /novo usuário/i })
    expect(createButton).toBeDisabled()
    expect(createButton).toHaveAttribute('aria-busy', 'true')
    await user.click(createButton)
    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()

    await act(async () => mutation.resolve())
    const createButtonAfter = screen.getByRole('button', { name: /novo usuário/i })
    expect(createButtonAfter).toBeEnabled()
    expect(createButtonAfter).toHaveAttribute('aria-busy', 'false')
  })

  it('desabilita e marca aria-busy na criação durante alteração de situação com isPending falsificado', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const situationMutation = mockControlledUpdateMutation({ forceIdle: true })
    const createMutation = mockCreateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    expect(situationMutation.mutateAsync).toHaveBeenCalledTimes(1)

    const createButton = screen.getByRole('button', { name: /novo usuário/i })
    expect(createButton).toBeDisabled()
    expect(createButton).toHaveAttribute('aria-busy', 'true')
    await user.click(createButton)

    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()
    expect(createMutation).not.toHaveBeenCalled()

    await act(async () => situationMutation.resolve())
    const createButtonAfter = screen.getByRole('button', { name: /novo usuário/i })
    expect(createButtonAfter).toBeEnabled()
    expect(createButtonAfter).toHaveAttribute('aria-busy', 'false')
    await user.click(createButtonAfter)
    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
  })

  it('impede submissões duplicadas de criação', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledCreateMutation({ forceIdle: true })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient)

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    const submit = screen.getByRole('button', { name: 'Confirmar criação' })

    await user.click(submit)
    await user.click(submit)

    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    await act(async () => mutation.resolve())
  })

  it('rejeita callback antigo de criação após fechar o painel', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const createMutate = vi.fn().mockResolvedValue(createdUser)
    mockCreateMutation({ mutateAsync: createMutate })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient)

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    const createSubmit = panelHandlers.onSubmit
    if (!createSubmit) throw new Error('Handler de criação não capturado')

    await user.click(
      within(screen.getByTestId('painel-usuario')).getByRole('button', {
        name: 'Fechar painel',
      }),
    )

    await act(async () => {
      await expect(createSubmit(fixtures.createInput)).rejects.toThrow(
        'Não foi possível cadastrar o usuário. Tente novamente.',
      )
    })

    expect(createMutate).not.toHaveBeenCalled()
  })

  it('não exibe sucesso tardio se o painel de criação for fechado durante a mutation', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledCreateMutation({ forceIdle: true })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient)

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))
    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)

    await user.click(
      within(screen.getByTestId('painel-usuario')).getByRole('button', {
        name: 'Fechar painel',
      }),
    )
    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()

    await act(async () => mutation.resolve())

    expect(screen.queryByText(/criado com sucesso/i)).not.toBeInTheDocument()
  })

  it('aceita criação com perfil presente no catálogo em cache', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const createMutate = vi.fn().mockResolvedValue(createdUser)
    mockCreateMutation({ mutateAsync: createMutate })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient, [{ id: 27, nome: 'psicologo', descricao: null }])

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))

    expect(createMutate).toHaveBeenCalledWith(fixtures.createInput)
  })

  it('rejeita criação com perfil_id ausente do catálogo em cache', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const createMutate = vi.fn().mockResolvedValue(createdUser)
    mockCreateMutation({ mutateAsync: createMutate })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient, [{ id: 11, nome: 'administrador', descricao: null }])

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    const createSubmit = panelHandlers.onSubmit
    if (!createSubmit) throw new Error('Handler de criação não capturado')

    await act(async () => {
      await expect(createSubmit(fixtures.createInput)).rejects.toThrow(
        'Dados de usuário inválidos. Confira os campos e tente novamente.',
      )
    })

    expect(createMutate).not.toHaveBeenCalled()
  })

  it('rejeita criação quando o catálogo em cache está vazio', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const createMutate = vi.fn().mockResolvedValue(createdUser)
    mockCreateMutation({ mutateAsync: createMutate })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient, [])

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    const createSubmit = panelHandlers.onSubmit
    if (!createSubmit) throw new Error('Handler de criação não capturado')

    await act(async () => {
      await expect(createSubmit(fixtures.createInput)).rejects.toThrow(
        'Dados de usuário inválidos. Confira os campos e tente novamente.',
      )
    })

    expect(createMutate).not.toHaveBeenCalled()
  })

  it('rejeita criação quando o catálogo não está no cache', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const createMutate = vi.fn().mockResolvedValue(createdUser)
    mockCreateMutation({ mutateAsync: createMutate })
    const queryClient = createQueryClient()

    renderPage({ queryClient })
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    const createSubmit = panelHandlers.onSubmit
    if (!createSubmit) throw new Error('Handler de criação não capturado')

    await act(async () => {
      await expect(createSubmit(fixtures.createInput)).rejects.toThrow(
        'Dados de usuário inválidos. Confira os campos e tente novamente.',
      )
    })

    expect(createMutate).not.toHaveBeenCalled()
  })

  it('abre o painel em modo edição ao clicar na ação da tabela', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)

    renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])

    expect(screen.getByTestId('painel-usuario')).toHaveAttribute('data-mode', 'edit')
    expect(screen.getByRole('button', { name: /novo usuário/i })).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: /inativar|bloquear|reativar/i }),
    ).not.toBeInTheDocument()
  })

  it('repassa o usuário selecionado ao painel de edição', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])

    expect(screen.getByTestId('usuario-id')).toHaveTextContent('8')
    expect(screen.getByTestId('usuario-nome')).toHaveTextContent('Diana Costa')
    expect(screen.getByTestId('usuario-email')).toHaveTextContent('diana@psicogestao.com')
    expect(screen.getByTestId('usuario-perfil-id')).toHaveTextContent('27')
  })

  it('exibe o rótulo de envio da edição no painel', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])

    const panel = screen.getByTestId('painel-usuario')
    expect(within(panel).getByText('Salvar alterações')).toBeInTheDocument()
    expect(within(panel).queryByText('Cadastrar usuário')).not.toBeInTheDocument()
    expect(
      within(panel).getByRole('button', { name: 'Confirmar edição' }),
    ).toBeInTheDocument()
  })

  it('envia o payload exato de edição, com perfil arbitrário e sem senha ou situação', async () => {
    const user = userEvent.setup()
    const refetch = mockSuccess(editUsers)
    const mutation = mockControlledEditMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    await user.click(screen.getByRole('button', { name: 'Confirmar edição' }))

    expect(mutation.mutateAsync).toHaveBeenCalledWith({
      id: 8,
      input: {
        nome: 'Diana Costa',
        email: 'diana@psicogestao.com',
        perfil_id: 27,
      },
    })
    const payload = mutation.mutateAsync.mock.calls[0][0]
    expect(Object.keys(payload.input)).toEqual(['nome', 'email', 'perfil_id'])
    expect(payload.input).not.toHaveProperty('senha')
    expect(payload.input).not.toHaveProperty('situacao')
    expect(refetch).not.toHaveBeenCalled()

    await act(async () => mutation.resolve())
  })

  it('fecha o painel e exibe notificação acessível após editar com sucesso', async () => {
    const user = userEvent.setup()
    const refetch = mockSuccess(editUsers)
    const mutation = mockControlledEditMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    await user.click(screen.getByRole('button', { name: 'Confirmar edição' }))

    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
    expect(screen.queryByText(/atualizado com sucesso/i)).not.toBeInTheDocument()

    await act(async () => mutation.resolve())

    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()
    const success = screen.getByText(
      'Usuário "Diana Costa Atualizada" atualizado com sucesso.',
    )
    expect(success.closest('[role="status"]')).toHaveAttribute('aria-live', 'polite')
    expect(refetch).not.toHaveBeenCalled()
  })

  it('mantém o painel de edição aberto e não exibe sucesso quando a edição falha', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const mutateAsync = vi.fn().mockRejectedValue({
      error: { code: 'CONFLICT', message: 'E-mail já cadastrado' },
    })
    installUpdateMutations(makeMutationStub(), makeMutationStub(mutateAsync))

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    await user.click(screen.getByRole('button', { name: 'Confirmar edição' }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
    expect(screen.queryByText(/atualizado com sucesso/i)).not.toBeInTheDocument()
  })

  it('fecha o painel de edição ao cancelar sem chamar a mutation', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const editMutate = vi.fn().mockResolvedValue(updatedUser)
    installUpdateMutations(makeMutationStub(), makeMutationStub(editMutate))

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    await user.click(
      within(screen.getByTestId('painel-usuario')).getByRole('button', {
        name: 'Fechar painel',
      }),
    )

    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()
    expect(editMutate).not.toHaveBeenCalled()
    expect(screen.getAllByRole('button', { name: 'Editar Diana Costa' })).toHaveLength(2)
    expect(screen.getByRole('button', { name: /novo usuário/i })).toBeEnabled()
  })

  it('limpa notificações anteriores ao abrir a edição', async () => {
    const user = userEvent.setup()
    mockSuccess()
    const mutation = mockControlledUpdateMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Ana Souza' })[0])
    await act(async () => mutation.resolve())
    expect(
      await screen.findByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Editar Ana Souza' })[0])

    expect(
      screen.queryByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).not.toBeInTheDocument()
    expect(screen.getByTestId('painel-usuario')).toHaveAttribute('data-mode', 'edit')
  })

  it('impede submissões duplicadas de edição com isPending falsificado', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const mutation = mockControlledEditMutation({ forceIdle: true })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    const submit = screen.getByRole('button', { name: 'Confirmar edição' })

    await user.click(submit)
    await user.click(submit)

    expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
    await act(async () => mutation.resolve())
  })

  it('impede a abertura da criação enquanto o painel de edição está aberto', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const createMutate = vi.fn().mockResolvedValue(createdUser)
    mockCreateMutation({ mutateAsync: createMutate })

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])

    const createButton = screen.getByRole('button', { name: /novo usuário/i })
    expect(createButton).toBeDisabled()
    await user.click(createButton)

    expect(screen.queryByText('Cadastrar usuário')).not.toBeInTheDocument()
    expect(screen.getByTestId('painel-usuario')).toHaveAttribute('data-mode', 'edit')
    expect(createMutate).not.toHaveBeenCalled()
  })

  it('impede a abertura da edição enquanto o painel de criação está aberto', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)

    renderPage()
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))

    expect(screen.getByTestId('painel-usuario')).toHaveAttribute('data-mode', 'create')
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect(screen.queryByTestId('dados-edicao')).not.toBeInTheDocument()
  })

  it('impede alterações de situação enquanto o painel de edição está aberto', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const situationMutate = vi.fn().mockResolvedValue(undefined)
    installUpdateMutations(makeMutationStub(situationMutate), makeMutationStub())

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])

    expect(
      screen.queryByRole('button', { name: /inativar|bloquear|reativar/i }),
    ).not.toBeInTheDocument()
    expect(situationMutate).not.toHaveBeenCalled()
  })

  it('impede a abertura da edição durante alteração de situação com isPending falsificado', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const situation = mockControlledUpdateMutation({ forceIdle: true })
    const editMutate = vi.fn().mockResolvedValue(updatedUser)
    installUpdateMutations(situation.situationStub, makeMutationStub(editMutate))

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Inativar Diana Costa' })[0])

    expect(situation.mutateAsync).toHaveBeenCalledTimes(1)

    const editButton = screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0]
    expect(editButton).toBeDisabled()
    expect(editButton).toHaveAttribute('aria-busy', 'true')
    await user.click(editButton)

    expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()
    expect(editMutate).not.toHaveBeenCalled()

    await act(async () => situation.resolve())
    const editButtons = screen.getAllByRole('button', { name: 'Editar Diana Costa' })
    expect(editButtons).toHaveLength(2)
    editButtons.forEach((button) => {
      expect(button).toBeEnabled()
      expect(button).toHaveAttribute('aria-busy', 'false')
    })
  })

  it('usa a ref de edição para bloquear a submissão de criação com isPending falsificado', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const createMutate = vi.fn().mockResolvedValue(createdUser)
    mockCreateMutation({ mutateAsync: createMutate })
    const editMutation = mockControlledEditMutation({ forceIdle: true })

    renderPage()
    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    const createSubmit = panelHandlers.onSubmit
    if (!createSubmit) throw new Error('Handler de criação não capturado')
    await user.click(
      within(screen.getByTestId('painel-usuario')).getByRole('button', {
        name: 'Fechar painel',
      }),
    )

    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    await user.click(screen.getByRole('button', { name: 'Confirmar edição' }))
    expect(editMutation.mutateAsync).toHaveBeenCalledTimes(1)

    await act(async () => {
      await expect(createSubmit(fixtures.createInput)).rejects.toThrow(
        'Não foi possível cadastrar o usuário. Tente novamente.',
      )
    })

    expect(createMutate).not.toHaveBeenCalled()
    await act(async () => editMutation.resolve())
  })

  it('usa a ref de criação para bloquear a submissão de edição com isPending falsificado', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const editMutate = vi.fn().mockResolvedValue(updatedUser)
    installUpdateMutations(makeMutationStub(), makeMutationStub(editMutate))
    const createMutation = mockControlledCreateMutation({ forceIdle: true })
    const queryClient = createQueryClient()
    seedProfileCatalog(queryClient)

    renderPage({ queryClient })
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    const editSubmit = panelHandlers.onSubmit
    if (!editSubmit) throw new Error('Handler de edição não capturado')
    await user.click(
      within(screen.getByTestId('painel-usuario')).getByRole('button', {
        name: 'Fechar painel',
      }),
    )

    await user.click(screen.getByRole('button', { name: /novo usuário/i }))
    await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))
    expect(createMutation.mutateAsync).toHaveBeenCalledTimes(1)

    await act(async () => {
      await expect(editSubmit(fixtures.editInput)).rejects.toThrow(
        'Não foi possível atualizar o usuário. Tente novamente.',
      )
    })

    expect(editMutate).not.toHaveBeenCalled()
    await act(async () => createMutation.resolve())
  })

  it('mantém instâncias independentes de useUpdateUser para situação e edição', async () => {
    const user = userEvent.setup()
    mockSuccess(editUsers)
    const situationMutate = vi.fn().mockResolvedValue(undefined)
    const editMutate = vi.fn().mockResolvedValue(updatedUser)
    installUpdateMutations(
      makeMutationStub(situationMutate),
      makeMutationStub(editMutate),
    )

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    await user.click(screen.getByRole('button', { name: 'Confirmar edição' }))

    expect(editMutate).toHaveBeenCalledTimes(1)
    expect(situationMutate).not.toHaveBeenCalled()

    await waitFor(() =>
      expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument(),
    )

    await user.click(screen.getAllByRole('button', { name: 'Inativar Diana Costa' })[0])

    expect(situationMutate).toHaveBeenCalledWith({ id: 8, input: { situacao: 'inativo' } })
    expect(editMutate).toHaveBeenCalledTimes(1)
  })

  it('não executa refetch manual em nenhum fluxo de edição', async () => {
    const user = userEvent.setup()
    const refetch = mockSuccess(editUsers)
    const mutation = mockControlledEditMutation()

    renderPage()
    await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
    await user.click(screen.getByRole('button', { name: 'Confirmar edição' }))

    expect(refetch).not.toHaveBeenCalled()
    await act(async () => mutation.resolve())
    expect(refetch).not.toHaveBeenCalled()
  })

  it('bloqueia alteração de situação para atendente ao invocar o handler diretamente', async () => {
    authState.user = userFor('atendente')
    const refetch = mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()

    const handler = tableHandlers.onSituationChange
    if (!handler) throw new Error('Handler de situação não capturado')

    await act(async () => {
      await handler(users[0], 'inativo')
    })

    expect(mutateAsync).not.toHaveBeenCalled()
    expect(screen.queryByText(/alterada com sucesso/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Alterando situação/i)).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Você não tem permissão para realizar esta operação.',
    )
    expect(refetch).not.toHaveBeenCalled()
  })

  it('mantém alteração de situação para administrador ao invocar o handler diretamente', async () => {
    mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()

    const handler = tableHandlers.onSituationChange
    if (!handler) throw new Error('Handler de situação não capturado')

    await act(async () => {
      await handler(users[0], 'inativo')
    })

    expect(mutateAsync).toHaveBeenCalledWith({ id: 1, input: { situacao: 'inativo' } })
    expect(
      await screen.findByText('Situação de "Ana Souza" alterada com sucesso.'),
    ).toBeInTheDocument()
  })

  it('aceita as quatro transições permitidas ao invocar o handler diretamente', async () => {
    mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()

    const handler = tableHandlers.onSituationChange
    if (!handler) throw new Error('Handler de situação não capturado')

    const allowedTransitions = [
      [users[0], 'inativo'],
      [users[0], 'bloqueado'],
      [users[1], 'ativo'],
      [users[2], 'ativo'],
    ] as const

    for (const [targetUser, targetSituacao] of allowedTransitions) {
      await act(async () => {
        await handler(targetUser, targetSituacao)
      })
    }

    expect(mutateAsync).toHaveBeenCalledTimes(4)
    expect(mutateAsync.mock.calls).toEqual([
      [{ id: 1, input: { situacao: 'inativo' } }],
      [{ id: 1, input: { situacao: 'bloqueado' } }],
      [{ id: 2, input: { situacao: 'ativo' } }],
      [{ id: 3, input: { situacao: 'ativo' } }],
    ])
  })

  it('recusa transição inativo → bloqueado ao invocar o handler diretamente', async () => {
    mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()

    const handler = tableHandlers.onSituationChange
    if (!handler) throw new Error('Handler de situação não capturado')

    await act(async () => {
      await handler(users[1], 'bloqueado')
    })

    expect(mutateAsync).not.toHaveBeenCalled()
    expect(screen.queryByText(/alterada com sucesso/i)).not.toBeInTheDocument()
  })

  it('recusa transição bloqueado → inativo e anuncia feedback acessível pelo wrapper', async () => {
    mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()

    const handler = tableHandlers.onSituationChange
    if (!handler) throw new Error('Handler de situação não capturado')

    await act(async () => {
      await handler(users[2], 'inativo')
    })

    expect(mutateAsync).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Transição de situação não permitida.')
    expect(screen.queryByText(/alterada com sucesso/i)).not.toBeInTheDocument()
  })

  it('recusa auto-transição ao invocar o handler diretamente', async () => {
    mockSuccess()
    const mutateAsync = mockUpdateMutation()

    renderPage()

    const handler = tableHandlers.onSituationChange
    if (!handler) throw new Error('Handler de situação não capturado')

    await act(async () => {
      await handler(users[0], 'ativo')
    })

    expect(mutateAsync).not.toHaveBeenCalled()
    expect(screen.queryByText(/alterada com sucesso/i)).not.toBeInTheDocument()
  })

  it('isola as sessões de criação e edição com o painel real', async () => {
    const usuario = userEvent.setup()
    const catalogo: ProfileCatalogItem[] = [
      { id: 27, nome: 'psicologo', descricao: null },
      { id: 11, nome: 'administrador', descricao: null },
    ]
    mockSuccess(editUsers)
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    renderPage({ useRealPanel: true })

    await usuario.click(screen.getByRole('button', { name: /novo usuário/i }))
    const nomeCriacao = await screen.findByLabelText(/nome/i)
    expect(nomeCriacao).toHaveValue('')
    await usuario.type(nomeCriacao, 'Nome temporário')
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()

    await usuario.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])

    const nomeEdicao = await screen.findByLabelText(/nome/i)
    expect(nomeEdicao).toHaveValue('Diana Costa')
    expect(screen.queryByDisplayValue('Nome temporário')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('diana@psicogestao.com')
  })

  it('reinicia os campos ao cancelar e reabrir a criação com o painel real', async () => {
    const usuario = userEvent.setup()
    const catalogo: ProfileCatalogItem[] = [
      { id: 27, nome: 'psicologo', descricao: null },
      { id: 11, nome: 'administrador', descricao: null },
    ]
    mockSuccess(editUsers)
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    renderPage({ useRealPanel: true })

    await usuario.click(screen.getByRole('button', { name: /novo usuário/i }))
    const nome = await screen.findByLabelText(/nome/i)
    const form = nome.closest('form')
    if (!form) throw new Error('Formulário não encontrado')

    await usuario.type(nome, 'Carla Dias')
    await usuario.type(within(form).getByLabelText(/e-mail/i), 'carla@psicogestao.com')
    await usuario.selectOptions(within(form).getByLabelText(/perfil/i), '27')
    await usuario.type(within(form).getByLabelText(/senha/i), 'Senha@123')
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))

    await usuario.click(screen.getByRole('button', { name: /novo usuário/i }))

    const nomeReaberto = await screen.findByLabelText(/nome/i)
    const formReaberto = nomeReaberto.closest('form')
    if (!formReaberto) throw new Error('Formulário reaberto não encontrado')

    expect(nomeReaberto).toHaveValue('')
    expect(within(formReaberto).getByLabelText(/e-mail/i)).toHaveValue('')
    expect(within(formReaberto).getByLabelText(/perfil/i)).toHaveValue('0')
    expect(within(formReaberto).getByLabelText(/senha/i)).toHaveValue('')
  })

  it('preserva valores do painel real durante refetch do catálogo na integração', async () => {
    const usuario = userEvent.setup()
    const catalogo: ProfileCatalogItem[] = [
      { id: 27, nome: 'psicologo', descricao: null },
      { id: 11, nome: 'administrador', descricao: null },
    ]
    mockSuccess(editUsers)
    vi.mocked(getProfiles).mockResolvedValue(catalogo)
    const queryClient = createQueryClient()

    renderPage({ useRealPanel: true, queryClient })
    await usuario.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])

    const nome = await screen.findByLabelText(/nome/i)
    await usuario.clear(nome)
    await usuario.type(nome, 'Diana Costa Atualizada')

    vi.mocked(getProfiles).mockResolvedValueOnce([])
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: profileKeys.list() })
    })

    expect(await screen.findByText(/catálogo de perfis está vazio/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/nome/i)).toBe(nome)
    expect(nome).toHaveValue('Diana Costa Atualizada')
    expect(screen.getByRole('button', { name: /salvar alterações/i })).toBeDisabled()
  })

  describe('proteção contra navegação com alterações não salvas', () => {
    it('navega normalmente com o painel fechado', async () => {
      mockSuccess()
      const { router } = renderPage()

      await navigateToPatients(router)

      expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/patients')
      expect(confirmSpy).not.toHaveBeenCalled()
    })

    it('navega normalmente com o painel aberto e o formulário limpo', async () => {
      const user = userEvent.setup()
      mockSuccess()
      const { router } = renderPage()

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      expect(panelState.dirty).toBe(false)

      await navigateToPatients(router)

      expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/patients')
      expect(confirmSpy).not.toHaveBeenCalled()
    })

    it('não pede confirmação ao navegar para a mesma localização com o painel alterado', async () => {
      const user = userEvent.setup()
      mockSuccess()
      const { router } = renderPage()

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      panelState.dirty = true

      await act(async () => {
        await router.navigate('/users')
      })

      expect(confirmSpy).not.toHaveBeenCalled()
      expect(router.state.location.pathname).toBe('/users')
      expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
    })

    it('protege o recarregamento com beforeunload quando o painel tem alterações', async () => {
      const user = userEvent.setup()
      mockSuccess()
      vi.mocked(getProfiles).mockResolvedValue(profileCatalogFixture)
      const queryClient = createQueryClient()
      seedProfileCatalog(queryClient)
      renderPage({ useRealPanel: true, queryClient })

      expect(isBeforeUnloadBlocked()).toBe(false)

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      const nome = await screen.findByLabelText(/nome/i)
      await user.type(nome, 'Carla Dias')

      expect(isBeforeUnloadBlocked()).toBe(true)
    })

    it('bloqueia a navegação com o painel aberto e o formulário alterado', async () => {
      const user = userEvent.setup()
      confirmSpy.mockReturnValue(false)
      mockSuccess()
      const { router } = renderPage()

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      panelState.dirty = true
      await navigateToPatients(router)

      await waitFor(() =>
        expect(confirmSpy).toHaveBeenCalledWith('Descartar as alterações não salvas?'),
      )
      expect(router.state.location.pathname).toBe('/users')
      expect(screen.getByTestId('painel-usuario')).toBeInTheDocument()
    })

    it('preserva painel, formulário e valores ao cancelar a saída', async () => {
      const user = userEvent.setup()
      confirmSpy.mockReturnValue(false)
      mockSuccess()
      vi.mocked(getProfiles).mockResolvedValue(profileCatalogFixture)
      const queryClient = createQueryClient()
      seedProfileCatalog(queryClient)
      const { router } = renderPage({ useRealPanel: true, queryClient })

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      const nome = await screen.findByLabelText(/nome/i)
      await user.type(nome, 'Carla Dias')

      await navigateToPatients(router)

      expect(router.state.location.pathname).toBe('/users')
      expect(screen.getByLabelText(/nome/i)).toBeInTheDocument()
      expect(nome).toBe(screen.getByLabelText(/nome/i))
      expect(nome).toHaveValue('Carla Dias')
    })

    it('navega e descarta o painel ao confirmar a saída', async () => {
      const user = userEvent.setup()
      confirmSpy.mockReturnValue(true)
      mockSuccess()
      const { router } = renderPage()

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      panelState.dirty = true
      await navigateToPatients(router)

      expect(await screen.findByText('Lista de pacientes')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/patients')
      expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument()
    })

    it('libera a navegação após salvar com sucesso', async () => {
      const user = userEvent.setup()
      mockSuccess()
      mockCreateMutation({ mutateAsync: vi.fn().mockResolvedValue(createdUser) })
      const queryClient = createQueryClient()
      seedProfileCatalog(queryClient)
      const { router } = renderPage({ queryClient })

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      panelState.dirty = true
      await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))

      await waitFor(() =>
        expect(screen.queryByTestId('painel-usuario')).not.toBeInTheDocument(),
      )
      await navigateToPatients(router)

      expect(router.state.location.pathname).toBe('/patients')
      expect(confirmSpy).not.toHaveBeenCalled()
    })

    it('preserva valores e mantém a proteção após erro na criação', async () => {
      const user = userEvent.setup()
      confirmSpy.mockReturnValue(false)
      mockSuccess()
      vi.mocked(getProfiles).mockResolvedValue(profileCatalogFixture)
      const createMutate = vi.fn().mockRejectedValue({
        error: { code: 'CONFLICT', message: 'E-mail já cadastrado' },
      })
      mockCreateMutation({ mutateAsync: createMutate })
      const queryClient = createQueryClient()
      seedProfileCatalog(queryClient)
      const { router } = renderPage({ useRealPanel: true, queryClient })

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      const nome = await screen.findByLabelText(/nome/i)
      const form = nome.closest('form')
      if (!form) throw new Error('Formulário não encontrado')

      await user.type(nome, 'Carla Dias')
      await user.type(within(form).getByLabelText(/e-mail/i), 'carla@psicogestao.com')
      await user.selectOptions(within(form).getByLabelText(/perfil/i), '27')
      await user.type(within(form).getByLabelText(/senha/i), 'Senha@123')
      await user.click(within(form).getByRole('button', { name: 'Cadastrar usuário' }))

      expect(await screen.findByRole('alert')).toBeInTheDocument()

      await navigateToPatients(router)

      expect(router.state.location.pathname).toBe('/users')
      expect(nome).toBe(screen.getByLabelText(/nome/i))
      expect(nome).toHaveValue('Carla Dias')
    })

    it('preserva valores e mantém a proteção após erro na edição', async () => {
      const user = userEvent.setup()
      confirmSpy.mockReturnValue(false)
      mockSuccess(editUsers)
      vi.mocked(getProfiles).mockResolvedValue(profileCatalogFixture)
      const editMutate = vi.fn().mockRejectedValue({
        error: { code: 'CONFLICT', message: 'E-mail já cadastrado' },
      })
      installUpdateMutations(makeMutationStub(), makeMutationStub(editMutate))
      const queryClient = createQueryClient()
      seedProfileCatalog(queryClient)
      const { router } = renderPage({ useRealPanel: true, queryClient })

      await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
      const nome = await screen.findByLabelText(/nome/i)
      await user.clear(nome)
      await user.type(nome, 'Diana Costa Atualizada')
      await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

      expect(await screen.findByRole('alert')).toBeInTheDocument()

      await navigateToPatients(router)

      expect(router.state.location.pathname).toBe('/users')
      expect(nome).toBe(screen.getByLabelText(/nome/i))
      expect(nome).toHaveValue('Diana Costa Atualizada')
    })

    it('não pede confirmação durante submissão pendente', async () => {
      const user = userEvent.setup()
      mockSuccess()
      const mutation = mockControlledCreateMutation({ forceIdle: true })
      const queryClient = createQueryClient()
      seedProfileCatalog(queryClient)
      const { router } = renderPage({ queryClient })

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      panelState.dirty = true
      await user.click(screen.getByRole('button', { name: 'Confirmar criação' }))
      expect(mutation.mutateAsync).toHaveBeenCalledTimes(1)

      await navigateToPatients(router)

      expect(confirmSpy).not.toHaveBeenCalled()
      expect(router.state.location.pathname).toBe('/patients')

      await act(async () => {
        mutation.resolve()
      })
    })

    it('preserva snapshot e valores durante refetch do catálogo e bloqueia a saída', async () => {
      const user = userEvent.setup()
      confirmSpy.mockReturnValue(false)
      mockSuccess(editUsers)
      vi.mocked(getProfiles).mockResolvedValue(profileCatalogFixture)
      const queryClient = createQueryClient()
      seedProfileCatalog(queryClient)
      const { router } = renderPage({ useRealPanel: true, queryClient })

      await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
      const nome = await screen.findByLabelText(/nome/i)
      await user.clear(nome)
      await user.type(nome, 'Diana Costa Atualizada')

      vi.mocked(getProfiles).mockResolvedValueOnce([])
      await act(async () => {
        await queryClient.refetchQueries({ queryKey: profileKeys.list() })
      })

      await navigateToPatients(router)

      expect(await screen.findByText(/catálogo de perfis está vazio/i)).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/users')
      expect(nome).toBe(screen.getByLabelText(/nome/i))
      expect(nome).toHaveValue('Diana Costa Atualizada')
    })

    it('preserva snapshot e valores quando o refetch do catálogo falha e bloqueia a saída', async () => {
      const user = userEvent.setup()
      confirmSpy.mockReturnValue(false)
      mockSuccess(editUsers)
      vi.mocked(getProfiles).mockResolvedValue(profileCatalogFixture)
      const queryClient = createQueryClient()
      seedProfileCatalog(queryClient)
      const { router } = renderPage({ useRealPanel: true, queryClient })

      await user.click(screen.getAllByRole('button', { name: 'Editar Diana Costa' })[0])
      const nome = await screen.findByLabelText(/nome/i)
      await user.clear(nome)
      await user.type(nome, 'Diana Costa Atualizada')

      vi.mocked(getProfiles).mockRejectedValueOnce(new Error('falha no refetch'))
      await act(async () => {
        await queryClient.refetchQueries({ queryKey: profileKeys.list() })
      })

      await navigateToPatients(router)

      expect(
        await screen.findByText(/catálogo de perfis não pôde ser atualizado/i),
      ).toBeInTheDocument()
      expect(confirmSpy).toHaveBeenCalledWith('Descartar as alterações não salvas?')
      expect(router.state.location.pathname).toBe('/users')
      expect(nome).toBe(screen.getByLabelText(/nome/i))
      expect(nome).toHaveValue('Diana Costa Atualizada')
    })

    it('não repete a confirmação para a mesma tentativa durante re-renderização', async () => {
      const user = userEvent.setup()
      let rerenderPage: () => void = () => {}
      mockSuccess()
      const { router, queryClient, rerender } = renderPage()
      rerenderPage = () =>
        rerender(
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
          </QueryClientProvider>,
        )

      confirmSpy.mockImplementation(() => {
        rerenderPage()
        return false
      })

      await user.click(screen.getByRole('button', { name: /novo usuário/i }))
      panelState.dirty = true
      await navigateToPatients(router)

      expect(confirmSpy).toHaveBeenCalledTimes(1)
      expect(router.state.location.pathname).toBe('/users')
    })
  })
})
