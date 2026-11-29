import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PROFILE_LABELS } from '../../auth/permissions'
import { getProfiles } from '../api/profilesApi'
import { profileKeys } from '../hooks/useProfiles'
import type { ProfileCatalogItem } from '../schemas/profileSchema'
import type { User } from '../types/user'
import { UserFormPanel, type UserFormPanelProps } from './UserFormPanel'

vi.mock('../api/profilesApi', () => ({
  getProfiles: vi.fn(),
}))

const catalogo: ProfileCatalogItem[] = [
  { id: 27, nome: 'psicologo', descricao: 'Atende pacientes vinculados.' },
  { id: 11, nome: 'administrador', descricao: null },
]

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 4,
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil_id: 27,
    perfil: 'psicologo',
    situacao: 'ativo',
    ultimo_login: null,
    criado_em: '2026-11-29T12:00:00.000Z',
    atualizado_em: '2026-11-29T12:00:00.000Z',
    ...overrides,
  }
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    )
  }
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  })
}

function renderPanel(props: UserFormPanelProps, queryClient = createQueryClient()) {
  return {
    queryClient,
    ...render(<UserFormPanel {...props} />, { wrapper: createWrapper(queryClient) }),
  }
}

async function refetchCatalog(queryClient: QueryClient) {
  await act(async () => {
    await queryClient.refetchQueries({ queryKey: profileKeys.list() })
  })
}

function createProps() {
  return {
    mode: 'create' as const,
    submitLabel: 'Cadastrar usuário',
    onSubmit: vi.fn().mockResolvedValue(undefined),
    onCancel: vi.fn(),
  }
}

function editProps(user: User) {
  return {
    mode: 'edit' as const,
    user,
    submitLabel: 'Salvar alterações',
    onSubmit: vi.fn().mockResolvedValue(undefined),
    onCancel: vi.fn(),
  }
}

beforeEach(() => {
  vi.mocked(getProfiles).mockReset()
})

describe('UserFormPanel', () => {
  it('exibe estado de carregamento acessível enquanto o catálogo é carregado', () => {
    vi.mocked(getProfiles).mockReturnValue(new Promise<ProfileCatalogItem[]>(() => {}))

    renderPanel(createProps())

    expect(screen.getByRole('status')).toHaveTextContent('Carregando perfis disponíveis...')
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
    expect(getProfiles).toHaveBeenCalledTimes(1)
  })

  it('renderiza o UserForm quando o catálogo é carregado com sucesso', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    renderPanel(createProps())

    expect(await screen.findByLabelText(/nome/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/senha/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cadastrar usuário' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('converte corretamente ids e labels do catálogo em opções', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    renderPanel(createProps())

    const options = within(await screen.findByLabelText(/perfil/i)).getAllByRole('option')
    expect(options.map((option) => (option as HTMLOptionElement).value)).toEqual(['0', '27', '11'])
    expect(options.map((option) => option.textContent)).toEqual([
      'Selecione um perfil',
      PROFILE_LABELS.psicologo,
      PROFILE_LABELS.administrador,
    ])
  })

  it('exibe aviso e não renderiza o formulário para catálogo vazio', async () => {
    vi.mocked(getProfiles).mockResolvedValue([])

    const { container } = renderPanel(createProps())

    expect(
      await screen.findByText('Não existem perfis disponíveis no momento.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Não existem perfis disponíveis no momento.',
    )
    expect(container.querySelector('form')).toBeNull()
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
  })

  it('exibe mensagem local clara quando o carregamento falha', async () => {
    vi.mocked(getProfiles).mockRejectedValue(new Error('falha de rede'))

    const { container } = renderPanel(createProps())

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os perfis disponíveis.',
    )
    expect(container.querySelector('form')).toBeNull()
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
  })

  it('oferece ação funcional de tentar novamente usando o refetch do hook', async () => {
    const user = userEvent.setup()
    vi.mocked(getProfiles)
      .mockRejectedValueOnce(new Error('falha temporária'))
      .mockResolvedValueOnce(catalogo)

    renderPanel(createProps())

    await user.click(await screen.findByRole('button', { name: /tentar novamente/i }))

    expect(await screen.findByLabelText(/nome/i)).toBeInTheDocument()
    expect(getProfiles).toHaveBeenCalledTimes(2)
  })

  it('substitui o retry do catálogo por status acessível durante a nova tentativa', async () => {
    const user = userEvent.setup()
    let resolveRetry: ((profiles: ProfileCatalogItem[]) => void) | undefined

    vi.mocked(getProfiles)
      .mockRejectedValueOnce(new Error('falha temporária'))
      .mockImplementationOnce(
        () =>
          new Promise<ProfileCatalogItem[]>((resolve) => {
            resolveRetry = resolve
          }),
      )

    renderPanel(createProps())

    await user.click(await screen.findByRole('button', { name: /tentar novamente/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Carregando perfis disponíveis...',
    )
    expect(screen.queryByRole('button', { name: /tentar novamente|tentando/i })).not.toBeInTheDocument()

    if (!resolveRetry) throw new Error('Retry do catálogo não foi iniciado')
    await act(async () => resolveRetry?.(catalogo))
  })

  it('renderiza o formulário de edição quando o perfil do usuário está no catálogo', async () => {
    const user = makeUser({ perfil_id: 27 })
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    renderPanel(editProps(user))

    expect(await screen.findByLabelText(/nome/i)).toHaveValue('Ana Souza')
    expect(screen.getByLabelText(/perfil/i)).toHaveValue('27')
    expect(screen.queryByLabelText(/senha/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('exibe inconsistência quando o perfil do usuário não está no catálogo', async () => {
    const user = makeUser({ id: 8, perfil_id: 999, perfil: 'atendente' })
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const { container } = renderPanel(editProps(user))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O perfil deste usuário não está disponível no catálogo.',
    )
    expect(container.querySelector('form')).toBeNull()
    expect(screen.queryByLabelText(/nome/i)).not.toBeInTheDocument()
  })

  it('não apresenta formulário em estados inválidos do catálogo', async () => {
    vi.mocked(getProfiles).mockRejectedValueOnce(new Error('falha'))
    const erro = renderPanel(createProps())

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(erro.container.querySelector('form')).toBeNull()
    erro.unmount()

    vi.mocked(getProfiles).mockResolvedValueOnce([])
    const vazio = renderPanel(createProps())

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Não existem perfis disponíveis no momento.',
      ),
    )
    expect(vazio.container.querySelector('form')).toBeNull()
  })

  it('delega propriedades e callbacks ao UserForm', async () => {
    const user = userEvent.setup()
    const props = createProps()
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    renderPanel(props)

    await user.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(props.onCancel).toHaveBeenCalledTimes(1)

    await user.type(screen.getByLabelText(/nome/i), 'Ana Souza')
    await user.type(screen.getByLabelText(/e-mail/i), 'ana@psicogestao.com')
    await user.selectOptions(screen.getByLabelText(/perfil/i), '27')
    await user.type(screen.getByLabelText(/senha/i), 'Senha@123')
    await user.click(screen.getByRole('button', { name: 'Cadastrar usuário' }))

    await waitFor(() => expect(props.onSubmit).toHaveBeenCalledTimes(1))
    expect(props.onSubmit).toHaveBeenCalledWith({
      nome: 'Ana Souza',
      email: 'ana@psicogestao.com',
      perfil_id: 27,
      senha: 'Senha@123',
    })
  })

  it('estabelece snapshot na primeira resposta bem-sucedida e utilizável', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const { queryClient } = renderPanel(createProps())

    expect(await screen.findByLabelText(/nome/i)).toBeInTheDocument()
    const opcoes = within(screen.getByLabelText(/perfil/i)).getAllByRole('option')
    expect(opcoes.map((option) => (option as HTMLOptionElement).value)).toEqual(['0', '27', '11'])

    vi.mocked(getProfiles).mockResolvedValueOnce([
      { id: 27, nome: 'psicologo', descricao: 'Nova descrição.' },
      { id: 11, nome: 'administrador', descricao: null },
    ])
    await refetchCatalog(queryClient)

    const opcoesAposRefetch = within(screen.getByLabelText(/perfil/i)).getAllByRole('option')
    expect(opcoesAposRefetch.map((option) => (option as HTMLOptionElement).value)).toEqual([
      '0',
      '27',
      '11',
    ])
  })

  it('mantém as opções do snapshot quando o refetch traz os mesmos perfis', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const { queryClient } = renderPanel(createProps())
    await screen.findByLabelText(/nome/i)

    vi.mocked(getProfiles).mockResolvedValueOnce([...catalogo])
    await refetchCatalog(queryClient)

    expect(screen.queryByText(/catálogo de perfis foi atualizado/i)).not.toBeInTheDocument()
    expect(
      within(screen.getByLabelText(/perfil/i))
        .getAllByRole('option')
        .map((option) => (option as HTMLOptionElement).value),
    ).toEqual(['0', '27', '11'])
  })

  it('mantém formulário e valores quando o refetch retorna catálogo vazio', async () => {
    const usuario = userEvent.setup()
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const { queryClient } = renderPanel(createProps())
    await screen.findByLabelText(/nome/i)
    const nome = screen.getByLabelText(/nome/i)
    await usuario.type(nome, 'Ana Souza')

    vi.mocked(getProfiles).mockResolvedValueOnce([])
    await refetchCatalog(queryClient)

    expect(await screen.findByText(/catálogo de perfis está vazio/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/nome/i)).toHaveValue('Ana Souza')
    expect(screen.getByLabelText(/nome/i)).toBe(nome)
  })

  it('mantém formulário e valores quando o refetch entra em erro', async () => {
    const usuario = userEvent.setup()
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const { queryClient } = renderPanel(createProps())
    await screen.findByLabelText(/nome/i)
    const nome = screen.getByLabelText(/nome/i)
    await usuario.type(nome, 'Ana Souza')

    vi.mocked(getProfiles).mockRejectedValueOnce(new Error('falha no refetch'))
    await refetchCatalog(queryClient)

    expect(
      await screen.findByText(/catálogo de perfis não pôde ser atualizado/i),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/nome/i)).toHaveValue('Ana Souza')
    expect(screen.getByLabelText(/nome/i)).toBe(nome)
    expect(screen.getByRole('button', { name: /salvar|cadastrar/i })).toBeDisabled()
  })

  it('faz retry após erro sem desmontar o formulário nem apagar valores', async () => {
    const usuario = userEvent.setup()
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const { queryClient } = renderPanel(createProps())
    await screen.findByLabelText(/nome/i)
    const nome = screen.getByLabelText(/nome/i)
    await usuario.type(nome, 'Ana Souza')

    vi.mocked(getProfiles).mockRejectedValueOnce(new Error('falha temporária'))
    await refetchCatalog(queryClient)

    expect(
      await screen.findByText(/catálogo de perfis não pôde ser atualizado/i),
    ).toBeInTheDocument()

    vi.mocked(getProfiles).mockResolvedValueOnce(catalogo)
    await usuario.click(screen.getByRole('button', { name: /tentar novamente/i }))

    await waitFor(() =>
      expect(screen.queryByText(/catálogo de perfis não pôde ser atualizado/i)).not.toBeInTheDocument(),
    )
    expect(screen.getByLabelText(/nome/i)).toBe(nome)
    expect(screen.getByLabelText(/nome/i)).toHaveValue('Ana Souza')
    await waitFor(() => expect(getProfiles).toHaveBeenCalledTimes(3))
  })

  it('exibe aviso não destrutivo quando o catálogo muda por id ou nome', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const { queryClient } = renderPanel(createProps())
    await screen.findByLabelText(/nome/i)

    vi.mocked(getProfiles).mockResolvedValueOnce([
      { id: 27, nome: 'psicologo', descricao: 'Somente a descrição mudou.' },
      { id: 11, nome: 'administrador', descricao: null },
    ])
    await refetchCatalog(queryClient)
    expect(screen.queryByText(/catálogo de perfis foi atualizado/i)).not.toBeInTheDocument()

    vi.mocked(getProfiles).mockResolvedValueOnce([
      { id: 27, nome: 'psicologo', descricao: null },
      { id: 99, nome: 'atendente', descricao: null },
    ])
    await refetchCatalog(queryClient)

    expect(await screen.findByText(/catálogo de perfis foi atualizado/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/nome/i)).toBeInTheDocument()
    expect(
      within(screen.getByLabelText(/perfil/i))
        .getAllByRole('option')
        .map((option) => (option as HTMLOptionElement).value),
    ).toEqual(['0', '27', '11'])
  })

  it('não desmonta o formulário quando o perfil do usuário é removido do catálogo', async () => {
    const usuario = userEvent.setup()
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const user = makeUser({ perfil_id: 27 })
    const props = editProps(user)
    const { queryClient } = renderPanel(props)
    await screen.findByLabelText(/nome/i)

    const nome = screen.getByLabelText(/nome/i)
    await usuario.clear(nome)
    await usuario.type(nome, 'Ana Maria Souza')

    vi.mocked(getProfiles).mockResolvedValueOnce([
      { id: 11, nome: 'administrador', descricao: null },
    ])
    await refetchCatalog(queryClient)

    expect(
      await screen.findByText('O perfil selecionado não está mais disponível. Escolha outro perfil.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/nome/i)).toBe(nome)
    expect(nome).toHaveValue('Ana Maria Souza')
    expect(screen.getByRole('button', { name: /salvar alterações/i })).toBeDisabled()
    expect(props.onSubmit).not.toHaveBeenCalled()
  })

  it('não reutiliza o snapshot ao trocar de usuário ou de modo', async () => {
    const usuario = userEvent.setup()
    vi.mocked(getProfiles).mockResolvedValue(catalogo)

    const primeiro = makeUser({ id: 4, nome: 'Ana Souza' })
    const segundo = makeUser({ id: 5, nome: 'Bruno Lima' })
    const { rerender } = renderPanel(editProps(primeiro))

    await screen.findByLabelText(/nome/i)
    await usuario.clear(screen.getByLabelText(/nome/i))
    await usuario.type(screen.getByLabelText(/nome/i), 'Texto da sessão anterior')

    rerender(<UserFormPanel {...editProps(segundo)} />)

    expect(screen.getByLabelText(/nome/i)).toHaveValue('Bruno Lima')
    expect(screen.queryByDisplayValue('Texto da sessão anterior')).not.toBeInTheDocument()

    rerender(<UserFormPanel {...createProps()} />)

    expect(screen.getByLabelText(/nome/i)).toHaveValue('')
    expect(screen.getByLabelText(/e-mail/i)).toHaveValue('')
    expect(screen.getByLabelText(/senha/i)).toHaveValue('')
  })
})
