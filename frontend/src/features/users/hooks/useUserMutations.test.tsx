import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createUser as createUserRequest,
  updateUser as updateUserRequest,
} from '../api/usersApi'
import type { User, UserCreateInput, UserUpdateInput } from '../types/user'
import { useCreateUser, useUpdateUser } from './useUserMutations'

vi.mock('../api/usersApi', () => ({
  createUser: vi.fn(),
  updateUser: vi.fn(),
}))

const createdUser: User = {
  id: 4,
  nome: 'Ana Souza',
  email: 'ana@psicogestao.com',
  perfil_id: 2,
  perfil: 'atendente',
  situacao: 'ativo',
  ultimo_login: null,
  criado_em: '2026-11-29T12:00:00.000Z',
  atualizado_em: '2026-11-29T12:00:00.000Z',
}

const updatedUser: User = {
  ...createdUser,
  situacao: 'bloqueado',
  atualizado_em: '2026-11-29T12:30:00.000Z',
}

const createInput: UserCreateInput = {
  nome: 'Ana Souza',
  email: 'ana@psicogestao.com',
  perfil_id: 2,
  senha: 'Senha@123',
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })

  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

let invalidateSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(createUserRequest).mockResolvedValue(createdUser)
  vi.mocked(updateUserRequest).mockResolvedValue(updatedUser)
  invalidateSpy = vi
    .spyOn(QueryClient.prototype, 'invalidateQueries')
    .mockResolvedValue(undefined)
})

afterEach(() => {
  invalidateSpy.mockRestore()
})

describe('useCreateUser', () => {
  it('envia o payload exato para a API', async () => {
    const { result } = renderHook(() => useCreateUser(), { wrapper: createWrapper() })

    await result.current.mutateAsync(createInput)

    expect(createUserRequest).toHaveBeenCalledTimes(1)
    expect(createUserRequest).toHaveBeenCalledWith(createInput)
    expect(Object.keys(vi.mocked(createUserRequest).mock.calls[0][0])).toEqual([
      'nome',
      'email',
      'perfil_id',
      'senha',
    ])
  })

  it('retorna o usuário criado', async () => {
    const { result } = renderHook(() => useCreateUser(), { wrapper: createWrapper() })

    await expect(result.current.mutateAsync(createInput)).resolves.toEqual(createdUser)
  })

  it('invalida a chave users após o sucesso', async () => {
    const { result } = renderHook(() => useCreateUser(), { wrapper: createWrapper() })

    await result.current.mutateAsync(createInput)

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['users'] })
  })

  it('preserva o erro original e não invalida cache após falha', async () => {
    const apiError = { error: { code: 'CONFLICT', message: 'E-mail já cadastrado' } }
    vi.mocked(createUserRequest).mockRejectedValueOnce(apiError)
    const { result } = renderHook(() => useCreateUser(), { wrapper: createWrapper() })

    await expect(result.current.mutateAsync(createInput)).rejects.toBe(apiError)
    expect(result.current.isSuccess).toBe(false)
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})

describe('useUpdateUser', () => {
  it('envia id e payload exatos para a API', async () => {
    const input: UserUpdateInput = { nome: 'Ana Maria Souza', perfil_id: 1 }
    const { result } = renderHook(() => useUpdateUser(), { wrapper: createWrapper() })

    await result.current.mutateAsync({ id: 4, input })

    expect(updateUserRequest).toHaveBeenCalledTimes(1)
    expect(updateUserRequest).toHaveBeenCalledWith(4, input)
  })

  it('retorna o usuário atualizado', async () => {
    const { result } = renderHook(() => useUpdateUser(), { wrapper: createWrapper() })

    await expect(
      result.current.mutateAsync({ id: 4, input: { situacao: 'bloqueado' } }),
    ).resolves.toEqual(updatedUser)
  })

  it('envia a situação utilizando UserUpdateInput', async () => {
    const input: UserUpdateInput = { situacao: 'bloqueado' }
    const { result } = renderHook(() => useUpdateUser(), { wrapper: createWrapper() })

    await result.current.mutateAsync({ id: 4, input })

    expect(updateUserRequest).toHaveBeenCalledWith(4, { situacao: 'bloqueado' })
    expect(Object.keys(vi.mocked(updateUserRequest).mock.calls[0][1])).toEqual(['situacao'])
  })

  it('invalida a chave users após o sucesso', async () => {
    const { result } = renderHook(() => useUpdateUser(), { wrapper: createWrapper() })

    await result.current.mutateAsync({ id: 4, input: { situacao: 'bloqueado' } })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['users'] })
  })

  it('preserva o erro original e não invalida cache após falha', async () => {
    const apiError = { error: { code: 'NOT_FOUND', message: 'Usuário não encontrado' } }
    vi.mocked(updateUserRequest).mockRejectedValueOnce(apiError)
    const { result } = renderHook(() => useUpdateUser(), { wrapper: createWrapper() })

    await expect(
      result.current.mutateAsync({ id: 4, input: { situacao: 'bloqueado' } }),
    ).rejects.toBe(apiError)
    expect(result.current.isSuccess).toBe(false)
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})
