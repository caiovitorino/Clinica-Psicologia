import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updatePatient as updatePatientRequest } from '../api/patientsApi'
import type { Patient, PatientUpdateInput } from '../types/patient'
import { useUpdatePatient, useUpdatePatientSituation } from './usePatientMutations'

vi.mock('../api/patientsApi', () => ({
  createPatient: vi.fn(),
  updatePatient: vi.fn(),
}))

function makePatient(): Patient {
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
  }
}

function unchangedInput(original: Patient): PatientUpdateInput {
  return {
    nome: original.nome,
    email: original.email,
    telefone: original.telefone,
    data_nascimento: original.data_nascimento.slice(0, 10),
    contato_emergencia: original.contato_emergencia,
    observacoes_administrativas: original.observacoes_administrativas,
  }
}

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

let invalidateSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(updatePatientRequest).mockResolvedValue(makePatient())
  invalidateSpy = vi
    .spyOn(QueryClient.prototype, 'invalidateQueries')
    .mockResolvedValue(undefined)
})

afterEach(() => {
  invalidateSpy.mockRestore()
})

describe('useUpdatePatient', () => {

  it('não envia PATCH quando não há alterações', async () => {
    const original = makePatient()
    const { result } = renderHook(() => useUpdatePatient(), { wrapper })

    await result.current.mutateAsync({
      id: original.id,
      original,
      input: unchangedInput(original),
    })

    expect(updatePatientRequest).not.toHaveBeenCalled()
  })

  it('envia no PATCH somente os campos modificados', async () => {
    const original = makePatient()
    const { result } = renderHook(() => useUpdatePatient(), { wrapper })

    await result.current.mutateAsync({
      id: original.id,
      original,
      input: { ...unchangedInput(original), telefone: '(71) 88888-4321' },
    })

    await waitFor(() => expect(updatePatientRequest).toHaveBeenCalledTimes(1))
    expect(updatePatientRequest).toHaveBeenCalledWith(original.id, {
      telefone: '(71) 88888-4321',
    })
  })
})

describe('useUpdatePatientSituation', () => {
  it('envia a desativação com payload exato', async () => {
    const { result } = renderHook(() => useUpdatePatientSituation(), { wrapper })

    await result.current.mutateAsync({ id: 7, situacao: 'inativo' })

    expect(updatePatientRequest).toHaveBeenCalledTimes(1)
    expect(updatePatientRequest).toHaveBeenCalledWith(7, { situacao: 'inativo' })
    expect(Object.keys(vi.mocked(updatePatientRequest).mock.calls[0][1])).toEqual([
      'situacao',
    ])
  })

  it('envia a reativação com payload exato', async () => {
    vi.mocked(updatePatientRequest).mockResolvedValueOnce({
      ...makePatient(),
      situacao: 'ativo',
    })
    const { result } = renderHook(() => useUpdatePatientSituation(), { wrapper })

    await result.current.mutateAsync({ id: 7, situacao: 'ativo' })

    expect(updatePatientRequest).toHaveBeenCalledWith(7, { situacao: 'ativo' })
    expect(Object.keys(vi.mocked(updatePatientRequest).mock.calls[0][1])).toEqual([
      'situacao',
    ])
  })

  it('invalida patientKeys.all após sucesso', async () => {
    const { result } = renderHook(() => useUpdatePatientSituation(), { wrapper })

    await result.current.mutateAsync({ id: 7, situacao: 'inativo' })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['patients'] })
  })

  it('não gera sucesso falso nem invalida cache em caso de erro', async () => {
    const apiError = { error: { code: 'FORBIDDEN', message: 'Negado' } }
    vi.mocked(updatePatientRequest).mockRejectedValueOnce(apiError)
    const { result } = renderHook(() => useUpdatePatientSituation(), { wrapper })

    await expect(
      result.current.mutateAsync({ id: 7, situacao: 'inativo' }),
    ).rejects.toEqual(apiError)

    expect(result.current.isSuccess).toBe(false)
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})
