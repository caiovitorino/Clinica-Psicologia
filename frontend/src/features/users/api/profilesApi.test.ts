import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { ZodError } from 'zod'
import { afterEach, describe, expect, it } from 'vitest'
import { apiClient } from '../../../shared/api/client'
import { getProfiles } from './profilesApi'

const originalAdapter = apiClient.defaults.adapter

const catalogo = [
  { id: 27, nome: 'psicologo', descricao: 'Acessa o próprio painel.' },
  { id: 11, nome: 'administrador', descricao: null },
]

function mockAdapter(data: unknown, status = 200): InternalAxiosRequestConfig[] {
  const calls: InternalAxiosRequestConfig[] = []

  const adapter = (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    calls.push(config)

    return Promise.resolve({
      data,
      status,
      statusText: status === 200 ? 'OK' : '',
      headers: {},
      config,
    } as AxiosResponse)
  }

  apiClient.defaults.adapter = adapter as unknown as typeof apiClient.defaults.adapter
  return calls
}

function expectRequest(config: InternalAxiosRequestConfig, method: string, url: string): void {
  expect(config.method?.toLowerCase()).toBe(method)
  expect(config.url).toBe(url)
}

async function expectParseRejection(promise: Promise<unknown>, message: string): Promise<void> {
  let caught: unknown

  try {
    await promise
  } catch (error) {
    caught = error
  }

  expect(caught).toBeInstanceOf(Error)
  expect((caught as Error).message).toBe(message)
  expect((caught as Error).cause).toBeInstanceOf(ZodError)
}

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
})

describe('getProfiles', () => {
  it('faz GET /profiles e retorna o catálogo validado', async () => {
    const calls = mockAdapter(catalogo)

    const result = await getProfiles()

    expect(result).toEqual(catalogo)
    expect(calls).toHaveLength(1)
    expectRequest(calls[0], 'get', '/profiles')
    expect(calls[0].data).toBeUndefined()
  })

  it('preserva descricao nula', async () => {
    mockAdapter([{ id: 11, nome: 'administrador', descricao: null }])

    const result = await getProfiles()

    expect(result).toEqual([{ id: 11, nome: 'administrador', descricao: null }])
    expect(result[0].descricao).toBeNull()
  })

  it('aceita catálogo vazio', async () => {
    mockAdapter([])

    const result = await getProfiles()

    expect(result).toEqual([])
  })

  it('rejeita resposta inválida preservando o erro do Zod em cause', async () => {
    mockAdapter([{ ...catalogo[0], id: 0 }])

    await expectParseRejection(getProfiles(), 'Resposta de catálogo de perfis inválida')
  })

  it('rejeita nome desconhecido', async () => {
    mockAdapter([{ id: 9, nome: 'gerente', descricao: null }])

    await expectParseRejection(getProfiles(), 'Resposta de catálogo de perfis inválida')
  })
})

describe('propagação de erros HTTP', () => {
  it('propaga o AxiosError original sem normalização', async () => {
    const config = { headers: {} } as InternalAxiosRequestConfig
    const response = {
      data: { error: { code: 'FORBIDDEN', message: 'Negado' } },
      status: 403,
      statusText: 'Forbidden',
      headers: {},
      config,
    } as AxiosResponse
    const axiosError = new AxiosError(
      'Request failed with status code 403',
      'ERR_BAD_REQUEST',
      config,
      undefined,
      response,
    )

    apiClient.defaults.adapter = (async () => {
      throw axiosError
    }) as unknown as typeof apiClient.defaults.adapter

    await expect(getProfiles()).rejects.toBe(axiosError)
  })
})
