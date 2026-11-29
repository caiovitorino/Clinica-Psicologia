import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { ZodError } from 'zod'
import { afterEach, describe, expect, it } from 'vitest'
import {
  apiClient,
  configureApiToken,
  setUnauthorizedHandler,
} from '../../../shared/api/client'
import type { Psychologist, PsychologistCreateInput } from '../types/psychologist'
import { createPsychologist, listPsychologists } from './psychologistsApi'

const originalAdapter = apiClient.defaults.adapter

const validPsychologist: Psychologist = {
  id: 1,
  usuario_id: 2,
  crp: '03/00001',
  area_atuacao: 'Psicologia Clínica',
  telefone: '(71) 99999-0001',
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

function validCreateInput(): PsychologistCreateInput {
  return {
    usuario_id: 2,
    crp: 'CRP-12345',
    area_atuacao: 'Psicologia Clínica',
  }
}

function mockAdapter(data: unknown, status = 200): InternalAxiosRequestConfig[] {
  const calls: InternalAxiosRequestConfig[] = []

  const adapter = (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    calls.push(config)

    return Promise.resolve({
      data,
      status,
      statusText: status === 201 ? 'Created' : 'OK',
      headers: {},
      config,
    } as AxiosResponse)
  }

  apiClient.defaults.adapter = adapter as unknown as typeof apiClient.defaults.adapter
  return calls
}

function mockApiError(status: number, code: string, message: string): AxiosError {
  const config = { headers: {} } as InternalAxiosRequestConfig
  const response = {
    data: { error: { code, message } },
    status,
    statusText: 'Erro',
    headers: {},
    config,
  } as AxiosResponse
  const axiosError = new AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_REQUEST',
    config,
    undefined,
    response,
  )

  apiClient.defaults.adapter = (async () => {
    throw axiosError
  }) as unknown as typeof apiClient.defaults.adapter

  return axiosError
}

function readBody(config: InternalAxiosRequestConfig): Record<string, unknown> {
  const raw: unknown = config.data
  const parsed: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw
  return parsed as Record<string, unknown>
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
  configureApiToken(null)
  setUnauthorizedHandler(null)
})

describe('listPsychologists', () => {
  it('faz GET /psychologists e retorna a lista validada', async () => {
    const calls = mockAdapter([validPsychologist])

    const result = await listPsychologists()

    expect(result).toEqual([validPsychologist])
    expect(calls).toHaveLength(1)
    expectRequest(calls[0], 'get', '/psychologists')
    expect(calls[0].data).toBeUndefined()
    expect(calls[0].params).toBeUndefined()
  })

  it('retorna lista vazia sem erro', async () => {
    mockAdapter([])

    await expect(listPsychologists()).resolves.toEqual([])
  })

  it('rejeita resposta inválida preservando o erro do Zod em cause', async () => {
    mockAdapter([{ ...validPsychologist, usuario: { ...validPsychologist.usuario, perfil: 'admin' } }])

    await expectParseRejection(
      listPsychologists(),
      'Resposta de listagem de psicólogos inválida',
    )
  })
})

describe('createPsychologist', () => {
  it('faz POST /psychologists com payload exato e normalizado', async () => {
    const calls = mockAdapter(validPsychologist, 201)

    const result = await createPsychologist({
      usuario_id: 2,
      crp: '  CRP-12345  ',
      area_atuacao: '  Psicologia Clínica  ',
    })

    expect(result).toEqual(validPsychologist)
    expect(calls).toHaveLength(1)
    expectRequest(calls[0], 'post', '/psychologists')

    const body = readBody(calls[0])
    expect(body).toEqual({
      usuario_id: 2,
      crp: 'CRP-12345',
      area_atuacao: 'Psicologia Clínica',
    })
    expect(Object.keys(body)).toEqual(['usuario_id', 'crp', 'area_atuacao'])
  })

  it('não dispara requisição quando há campo adicional', async () => {
    const calls = mockAdapter(validPsychologist, 201)
    const input = {
      ...validCreateInput(),
      telefone: '(71) 99999-0001',
    } as PsychologistCreateInput

    await expect(createPsychologist(input)).rejects.toThrow('Dados de psicólogo inválidos')
    expect(calls).toHaveLength(0)
  })

  it('rejeita resposta inválida preservando o erro do Zod em cause', async () => {
    mockAdapter({ ...validPsychologist, crp: 123 }, 201)

    await expectParseRejection(
      createPsychologist(validCreateInput()),
      'Resposta de psicólogo inválida',
    )
  })
})

describe('propagação de erros HTTP', () => {
  const errorCases: Array<[
    number,
    string,
    string,
    () => Promise<unknown>,
  ]> = [
    [401, 'UNAUTHORIZED', 'Token Bearer ausente', () => listPsychologists()],
    [403, 'FORBIDDEN', 'Perfil não autorizado', () => listPsychologists()],
    [409, 'CONFLICT', 'CRP já cadastrado', () => createPsychologist(validCreateInput())],
  ]

  it.each(errorCases)(
    'propaga o AxiosError original para status %i (%s)',
    async (status, code, message, operation) => {
      const axiosError = mockApiError(status, code, message)

      await expect(operation()).rejects.toBe(axiosError)
    },
  )
})
