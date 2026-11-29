import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getProfiles } from '../api/profilesApi'
import type { ProfileCatalogItem } from '../schemas/profileSchema'
import { profileKeys, useProfiles } from './useProfiles'

vi.mock('../api/profilesApi', () => ({
  getProfiles: vi.fn(),
}))

const catalogo: ProfileCatalogItem[] = [
  { id: 27, nome: 'psicologo', descricao: 'Acessa o próprio painel.' },
  { id: 11, nome: 'administrador', descricao: null },
]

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

describe('useProfiles', () => {
  it('chama getProfiles uma vez', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)
    const { result } = renderHook(() => useProfiles(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(getProfiles).toHaveBeenCalledTimes(1)
  })

  it('retorna os perfis obtidos pela API', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)
    const { result } = renderHook(() => useProfiles(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(catalogo)
  })

  it('usa a query key de catálogo e armazena os dados no cache', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)
    const queryClient = createQueryClient()
    const { result } = renderHook(() => useProfiles(), {
      wrapper: createWrapper(queryClient),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(profileKeys.all).toEqual(['profiles'])
    expect(profileKeys.list()).toEqual(['profiles', 'list'])
    expect(queryClient.getQueryData<ProfileCatalogItem[]>(profileKeys.list())).toEqual(catalogo)
  })

  it('preserva o erro original da API', async () => {
    const apiError = { error: { code: 'FORBIDDEN', message: 'Negado' } }
    vi.mocked(getProfiles).mockRejectedValueOnce(apiError)
    const { result } = renderHook(() => useProfiles(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBe(apiError)
    expect(result.current.data).toBeUndefined()
  })

  it('deduz a chamada entre instâncias simultâneas com a mesma query key', async () => {
    vi.mocked(getProfiles).mockResolvedValue(catalogo)
    const wrapper = createWrapper(createQueryClient())

    const first = renderHook(() => useProfiles(), { wrapper })
    const second = renderHook(() => useProfiles(), { wrapper })

    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    await waitFor(() => expect(second.result.current.isSuccess).toBe(true))
    expect(getProfiles).toHaveBeenCalledTimes(1)
    expect(second.result.current.data).toEqual(catalogo)
  })

  it('trata catálogo vazio como sucesso', async () => {
    vi.mocked(getProfiles).mockResolvedValue([])
    const { result } = renderHook(() => useProfiles(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
    expect(result.current.isError).toBe(false)
  })
})
