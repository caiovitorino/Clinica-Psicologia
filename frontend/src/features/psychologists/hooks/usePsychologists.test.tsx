import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createPsychologist as createPsychologistRequest,
  listPsychologists,
} from '../api/psychologistsApi'
import type { Psychologist, PsychologistCreateInput } from '../types/psychologist'
import { psychologistKeys } from './psychologistsKeys'
import { useCreatePsychologist, usePsychologists } from './usePsychologists'

vi.mock('../api/psychologistsApi', () => ({
  listPsychologists: vi.fn(),
  createPsychologist: vi.fn(),
}))

const validPsychologist: Psychologist = {
  id: 1,
  usuario_id: 2,
  crp: '03/00001',
  area_atuacao: 'Psicologia Clínica',
  telefone: null,
  minibio: null,
  criado_em: '2026-11-28T12:00:00.000Z',
  atualizado_em: '2026-11-28T12:00:00.000Z',
  usuario: {
    id: 2,
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil: 'psicologo',
    situacao: 'ativo',
  },
}

const createInput: PsychologistCreateInput = {
  usuario_id: 3,
  crp: 'CRP-12345',
  area_atuacao: 'Psicologia Organizacional',
}

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

let invalidateSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.clearAllMocks()
  invalidateSpy = vi
    .spyOn(QueryClient.prototype, 'invalidateQueries')
    .mockResolvedValue(undefined)
})

afterEach(() => {
  invalidateSpy.mockRestore()
})

describe('usePsychologists', () => {
  it('expõe estado de carregamento antes da resposta', async () => {
    let resolveList: (value: Psychologist[]) => void = () => {}
    vi.mocked(listPsychologists).mockImplementation(
      () =>
        new Promise<Psychologist[]>((resolve) => {
          resolveList = resolve
        }),
    )

    const { result } = renderHook(() => usePsychologists(), {
      wrapper: createWrapper(createQueryClient()),
    })

    expect(result.current.isPending).toBe(true)
    expect(result.current.data).toBeUndefined()

    await act(async () => {
      resolveList([validPsychologist])
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })

  it('retorna a lista preenchida obtida pela API', async () => {
    vi.mocked(listPsychologists).mockResolvedValue([validPsychologist])
    const { result } = renderHook(() => usePsychologists(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([validPsychologist])
  })

  it('trata lista vazia como sucesso', async () => {
    vi.mocked(listPsychologists).mockResolvedValue([])
    const { result } = renderHook(() => usePsychologists(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual([])
    expect(result.current.isError).toBe(false)
  })

  it('preserva o erro original da API', async () => {
    const apiError = { error: { code: 'FORBIDDEN', message: 'Negado' } }
    vi.mocked(listPsychologists).mockRejectedValueOnce(apiError)
    const { result } = renderHook(() => usePsychologists(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBe(apiError)
    expect(result.current.data).toBeUndefined()
  })

  it('usa as query keys centralizadas e armazena a listagem no cache', async () => {
    vi.mocked(listPsychologists).mockResolvedValue([validPsychologist])
    const queryClient = createQueryClient()
    const { result } = renderHook(() => usePsychologists(), {
      wrapper: createWrapper(queryClient),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(psychologistKeys.all).toEqual(['psychologists'])
    expect(psychologistKeys.list()).toEqual(['psychologists', 'list'])
    expect(queryClient.getQueryData<Psychologist[]>(psychologistKeys.list())).toEqual([
      validPsychologist,
    ])
  })
})

describe('useCreatePsychologist', () => {
  it('envia o payload exato para a API', async () => {
    vi.mocked(createPsychologistRequest).mockResolvedValue(validPsychologist)
    const { result } = renderHook(() => useCreatePsychologist(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await result.current.mutateAsync(createInput)

    expect(createPsychologistRequest).toHaveBeenCalledTimes(1)
    expect(createPsychologistRequest).toHaveBeenCalledWith(createInput)
    expect(Object.keys(vi.mocked(createPsychologistRequest).mock.calls[0][0])).toEqual([
      'usuario_id',
      'crp',
      'area_atuacao',
    ])
  })

  it('retorna o psicólogo criado', async () => {
    vi.mocked(createPsychologistRequest).mockResolvedValue(validPsychologist)
    const { result } = renderHook(() => useCreatePsychologist(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await expect(result.current.mutateAsync(createInput)).resolves.toEqual(validPsychologist)
  })

  it('invalida a query de listagem após o sucesso', async () => {
    vi.mocked(createPsychologistRequest).mockResolvedValue(validPsychologist)
    const { result } = renderHook(() => useCreatePsychologist(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await result.current.mutateAsync(createInput)

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: psychologistKeys.all })
  })

  it('propaga erro 409 sem converter a resposta', async () => {
    const apiError = { error: { code: 'CONFLICT', message: 'CRP já cadastrado' } }
    vi.mocked(createPsychologistRequest).mockRejectedValueOnce(apiError)
    const { result } = renderHook(() => useCreatePsychologist(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await expect(result.current.mutateAsync(createInput)).rejects.toBe(apiError)
    await waitFor(() => expect(result.current.isError).toBe(true))
  })

  it('não invalida cache quando a mutation falha', async () => {
    vi.mocked(createPsychologistRequest).mockRejectedValueOnce(
      new Error('Falha de rede'),
    )
    const { result } = renderHook(() => useCreatePsychologist(), {
      wrapper: createWrapper(createQueryClient()),
    })

    await expect(result.current.mutateAsync(createInput)).rejects.toThrow('Falha de rede')
    expect(result.current.isSuccess).toBe(false)
    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})
