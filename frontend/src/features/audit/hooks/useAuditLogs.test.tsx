import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../../../shared/api/client'
import { listAuditLogs } from '../api/auditApi'
import type { AuditFilters, AuditLog } from '../types/audit'
import { auditKeys } from './auditKeys'
import { useAuditLogs } from './useAuditLogs'

vi.mock('../api/auditApi', () => ({
  listAuditLogs: vi.fn(),
}))

const loginLog: AuditLog = {
  id: 7,
  usuario_id: 1,
  acao: 'LOGIN',
  entidade: 'usuarios',
  entidade_id: 1,
  detalhes: { resultado: 'sucesso' },
  ip_origem: '127.0.0.1',
  criado_em: '2026-11-28T12:00:00.000Z',
}

const logoutLog: AuditLog = {
  id: 8,
  usuario_id: null,
  acao: 'LOGOUT',
  entidade: 'usuarios',
  entidade_id: null,
  detalhes: { resultado: 'sucesso' },
  ip_origem: null,
  criado_em: '2026-11-28T12:01:00.000Z',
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

let getSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.clearAllMocks()
  getSpy = vi.spyOn(apiClient, 'get')
})

afterEach(() => {
  getSpy.mockRestore()
})

describe('useAuditLogs', () => {
  it('chama listAuditLogs uma vez na consulta inicial', async () => {
    vi.mocked(listAuditLogs).mockResolvedValue([loginLog])
    const { result } = renderHook(() => useAuditLogs(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(listAuditLogs).toHaveBeenCalledTimes(1)
  })

  it('retorna os registros obtidos pela API', async () => {
    vi.mocked(listAuditLogs).mockResolvedValue([loginLog, logoutLog])
    const { result } = renderHook(() => useAuditLogs(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([loginLog, logoutLog])
  })

  it('expõe estado de carregamento antes da resposta', async () => {
    let resolveList: (value: AuditLog[]) => void = () => {}
    vi.mocked(listAuditLogs).mockImplementation(
      () =>
        new Promise<AuditLog[]>((resolve) => {
          resolveList = resolve
        }),
    )
    const { result } = renderHook(() => useAuditLogs(), {
      wrapper: createWrapper(createQueryClient()),
    })

    expect(result.current.isPending).toBe(true)
    expect(result.current.data).toBeUndefined()

    await act(async () => {
      resolveList([loginLog])
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('preserva o erro original da API', async () => {
    const apiError = { error: { code: 'FORBIDDEN', message: 'Negado' } }
    vi.mocked(listAuditLogs).mockRejectedValueOnce(apiError)
    const { result } = renderHook(() => useAuditLogs(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBe(apiError)
    expect(result.current.data).toBeUndefined()
  })

  it('usa os filtros recebidos na consulta', async () => {
    const filters: AuditFilters = { acao: 'LOGIN', limit: 10 }
    vi.mocked(listAuditLogs).mockResolvedValue([loginLog])
    const { result } = renderHook(() => useAuditLogs(filters), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(listAuditLogs).toHaveBeenCalledWith(filters)
  })

  it('compartilha cache entre consultas com a mesma chave normalizada', async () => {
    vi.mocked(listAuditLogs).mockResolvedValue([loginLog])
    const queryClient = createQueryClient()
    const wrapper = createWrapper(queryClient)

    const first = renderHook(() => useAuditLogs({ acao: 'LOGIN' }), { wrapper })
    const second = renderHook(() => useAuditLogs({ acao: ' LOGIN ' }), { wrapper })

    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    await waitFor(() => expect(second.result.current.isSuccess).toBe(true))
    expect(listAuditLogs).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData<AuditLog[]>(auditKeys.list({ acao: 'LOGIN' }))).toEqual([
      loginLog,
    ])
    expect(second.result.current.data).toEqual([loginLog])
  })

  it('separa o cache para filtros diferentes', async () => {
    vi.mocked(listAuditLogs).mockImplementation(async (filters) =>
      filters?.acao === 'LOGIN' ? [loginLog] : [logoutLog],
    )
    const queryClient = createQueryClient()
    const wrapper = createWrapper(queryClient)

    const first = renderHook(() => useAuditLogs({ acao: 'LOGIN' }), { wrapper })
    const second = renderHook(() => useAuditLogs({ acao: 'LOGOUT' }), { wrapper })

    await waitFor(() => expect(first.result.current.isSuccess).toBe(true))
    await waitFor(() => expect(second.result.current.isSuccess).toBe(true))
    expect(listAuditLogs).toHaveBeenCalledTimes(2)
    expect(queryClient.getQueryData<AuditLog[]>(auditKeys.list({ acao: 'LOGIN' }))).toEqual([
      loginLog,
    ])
    expect(queryClient.getQueryData<AuditLog[]>(auditKeys.list({ acao: 'LOGOUT' }))).toEqual([
      logoutLog,
    ])
  })

  it('faz refetch quando os filtros mudam', async () => {
    vi.mocked(listAuditLogs).mockImplementation(async (filters) =>
      filters?.acao === 'LOGIN' ? [loginLog] : [logoutLog],
    )
    const { result, rerender } = renderHook(
      ({ filters }: { filters?: AuditFilters }) => useAuditLogs(filters),
      {
        initialProps: { filters: { acao: 'LOGIN' } },
        wrapper: createWrapper(createQueryClient()),
      },
    )

    await waitFor(() => expect(result.current.data).toEqual([loginLog]))

    rerender({ filters: { acao: 'LOGOUT' } })

    await waitFor(() => expect(result.current.data).toEqual([logoutLog]))
    expect(listAuditLogs).toHaveBeenCalledTimes(2)
    expect(listAuditLogs).toHaveBeenLastCalledWith({ acao: 'LOGOUT' })
  })

  it('trata lista vazia como sucesso', async () => {
    vi.mocked(listAuditLogs).mockResolvedValue([])
    const { result } = renderHook(() => useAuditLogs(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
    expect(result.current.isError).toBe(false)
  })

  it('usa exclusivamente a API da B2, sem chamadas HTTP próprias', async () => {
    vi.mocked(listAuditLogs).mockResolvedValue([loginLog])
    const { result } = renderHook(() => useAuditLogs(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(listAuditLogs).toHaveBeenCalledTimes(1)
    expect(result.current.data).toEqual([loginLog])
    expect(getSpy).not.toHaveBeenCalled()
  })

  it('propaga erro de filtros inválidos sem disparar chamada HTTP', async () => {
    const validationError = new Error('Filtros de auditoria inválidos')
    vi.mocked(listAuditLogs).mockRejectedValueOnce(validationError)
    const { result } = renderHook(() => useAuditLogs({ usuario_id: 0 }), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBe(validationError)
    expect(getSpy).not.toHaveBeenCalled()
  })
})
