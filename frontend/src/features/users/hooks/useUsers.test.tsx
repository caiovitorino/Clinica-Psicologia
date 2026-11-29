import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { listUsers } from '../api/usersApi'
import type { User } from '../types/user'
import { useUsers, userKeys } from './useUsers'

vi.mock('../api/usersApi', () => ({
  listUsers: vi.fn(),
}))

const validUser: User = {
  id: 1,
  nome: 'Administrador Geral',
  email: 'admin@psicogestao.com',
  perfil_id: 1,
  perfil: 'administrador',
  situacao: 'ativo',
  ultimo_login: '2026-11-28T12:00:00.000Z',
  criado_em: '2026-11-28T12:00:00.000Z',
  atualizado_em: '2026-11-28T12:00:00.000Z',
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useUsers', () => {
  it('chama listUsers uma vez', async () => {
    vi.mocked(listUsers).mockResolvedValue([validUser])
    const { result } = renderHook(() => useUsers(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(listUsers).toHaveBeenCalledTimes(1)
  })

  it('retorna os usuários obtidos pela API', async () => {
    vi.mocked(listUsers).mockResolvedValue([validUser])
    const { result } = renderHook(() => useUsers(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([validUser])
  })

  it('armazena os usuários na query key de listagem', async () => {
    vi.mocked(listUsers).mockResolvedValue([validUser])
    const queryClient = createQueryClient()
    const { result } = renderHook(() => useUsers(), {
      wrapper: createWrapper(queryClient),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(queryClient.getQueryData<User[]>(userKeys.list())).toEqual([validUser])
  })

  it('chama listUsers sem argumentos', async () => {
    vi.mocked(listUsers).mockResolvedValue([validUser])
    const { result } = renderHook(() => useUsers(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(vi.mocked(listUsers).mock.calls[0]).toEqual([])
  })

  it('preserva o erro original da API', async () => {
    const apiError = { error: { code: 'FORBIDDEN', message: 'Negado' } }
    vi.mocked(listUsers).mockRejectedValueOnce(apiError)
    const { result } = renderHook(() => useUsers(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBe(apiError)
    expect(result.current.data).toBeUndefined()
  })
})
