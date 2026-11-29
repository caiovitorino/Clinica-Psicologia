import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { ZodError } from 'zod'
import { afterEach, describe, expect, it } from 'vitest'
import {
  apiClient,
  configureApiToken,
  setUnauthorizedHandler,
} from '../../../shared/api/client'
import type { AuditLog } from '../types/audit'
import { listAuditLogs } from './auditApi'

const originalAdapter = apiClient.defaults.adapter

const validAuditLog: AuditLog = {
  id: 7,
  usuario_id: 1,
  acao: 'LOGIN',
  entidade: 'usuarios',
  entidade_id: 1,
  detalhes: { resultado: 'sucesso' },
  ip_origem: '127.0.0.1',
  criado_em: '2026-11-28T12:00:00.000Z',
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

describe('listAuditLogs', () => {
  it('faz GET /audit-logs sem filtros e retorna a lista validada', async () => {
    const calls = mockAdapter([validAuditLog])

    const result = await listAuditLogs()

    expect(result).toEqual([validAuditLog])
    expect(calls).toHaveLength(1)
    expectRequest(calls[0], 'get', '/audit-logs')
    expect(calls[0].params).toBeUndefined()
    expect(calls[0].data).toBeUndefined()
  })

  it('envia somente os filtros preenchidos, normalizados', async () => {
    const calls = mockAdapter([])

    await listAuditLogs({
      usuario_id: 3,
      acao: '  LOGIN  ',
      entidade: '   ',
      limit: 10,
    })

    expect(calls[0].params).toEqual({ usuario_id: 3, acao: 'LOGIN', limit: 10 })
  })

  it('omite filtros vazios ou indefinidos', async () => {
    const calls = mockAdapter([])

    await listAuditLogs({
      usuario_id: undefined,
      acao: '',
      entidade: '   ',
      de: undefined,
      ate: undefined,
      limit: undefined,
      offset: undefined,
    })

    expect(calls[0].params).toBeUndefined()
  })

  it('preserva limit e offset informados', async () => {
    const calls = mockAdapter([])

    await listAuditLogs({ limit: 100, offset: 0 })

    expect(calls[0].params).toEqual({ limit: 100, offset: 0 })
  })

  it('preserva o horário enviado em de e ate', async () => {
    const calls = mockAdapter([])

    await listAuditLogs({
      de: '2026-11-28T08:30:12',
      ate: '2026-11-28 17:45:09',
    })

    expect(calls[0].params).toEqual({
      de: '2026-11-28T08:30:12',
      ate: '2026-11-28 17:45:09',
    })
  })

  it('normaliza datetime-local para o formato do backend sem converter fuso', async () => {
    const calls = mockAdapter([])

    await listAuditLogs({
      de: '2026-11-28T08:30',
      ate: '2026-11-28T17:45',
    })

    expect(calls[0].params).toEqual({
      de: '2026-11-28T08:30:00',
      ate: '2026-11-28T17:45:00',
    })
  })

  it('retorna lista vazia sem erro', async () => {
    mockAdapter([])

    await expect(listAuditLogs()).resolves.toEqual([])
  })

  it('retorna registros válidos com campos nulos e detalhes aninhados', async () => {
    const sistema: AuditLog = {
      id: 8,
      usuario_id: null,
      acao: 'LOGIN_FALHOU',
      entidade: 'usuarios',
      entidade_id: null,
      detalhes: { motivo: 'usuario_inexistente', tentativas: [1, 2] },
      ip_origem: null,
      criado_em: '2026-11-28T12:01:00.000Z',
    }
    mockAdapter([validAuditLog, sistema])

    await expect(listAuditLogs()).resolves.toEqual([validAuditLog, sistema])
  })

  it('rejeita resposta inválida preservando o erro do Zod em cause', async () => {
    mockAdapter([{ ...validAuditLog, acao: 123 }])

    await expectParseRejection(
      listAuditLogs(),
      'Resposta de listagem de auditoria inválida',
    )
  })

  it('não dispara requisição com usuario_id inválido', async () => {
    const calls = mockAdapter([])

    await expect(listAuditLogs({ usuario_id: 0 })).rejects.toThrow('Filtros de auditoria inválidos')
    await expect(listAuditLogs({ usuario_id: -1 })).rejects.toThrow('Filtros de auditoria inválidos')
    await expect(listAuditLogs({ usuario_id: 1.5 })).rejects.toThrow('Filtros de auditoria inválidos')

    expect(calls).toHaveLength(0)
  })

  it('não dispara requisição com filtro desconhecido ou texto acima de 60 caracteres', async () => {
    const calls = mockAdapter([])

    await expect(
      listAuditLogs({ nome_usuario: 'Ana' } as unknown as Parameters<typeof listAuditLogs>[0]),
    ).rejects.toThrow('Filtros de auditoria inválidos')
    await expect(listAuditLogs({ acao: 'A'.repeat(61) })).rejects.toThrow(
      'Filtros de auditoria inválidos',
    )

    expect(calls).toHaveLength(0)
  })
})

describe('propagação de erros HTTP', () => {
  it.each([
    [401, 'UNAUTHORIZED', 'Token Bearer ausente'],
    [403, 'FORBIDDEN', 'Perfil não autorizado'],
    [500, 'INTERNAL_ERROR', 'Erro interno do servidor'],
  ])('propaga o AxiosError original para status %i (%s)', async (status, code, message) => {
    const axiosError = mockApiError(status, code, message)

    await expect(listAuditLogs()).rejects.toBe(axiosError)
  })
})
