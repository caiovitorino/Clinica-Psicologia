import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { ZodError } from 'zod'
import { afterEach, describe, expect, it } from 'vitest'
import { apiClient, configureApiToken, setUnauthorizedHandler } from '../../../shared/api/client'
import type { User, UserCreateInput, UserUpdateInput } from '../types/user'
import { createUser, listUsers, updateUser } from './usersApi'

const originalAdapter = apiClient.defaults.adapter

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

function validCreateInput(): UserCreateInput {
  return {
    nome: 'Ana Souza',
    email: 'ana@psicogestao.com',
    perfil_id: 2,
    senha: 'Senha@123',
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

async function expectEmptyUpdateRejection(input: UserUpdateInput): Promise<void> {
  let caught: unknown

  try {
    await updateUser(7, input)
  } catch (error) {
    caught = error
  }

  expect(caught).toBeInstanceOf(Error)
  expect((caught as Error).message).toBe('Dados de atualização do usuário inválidos')

  const cause: unknown = (caught as Error).cause
  expect(cause).toBeInstanceOf(ZodError)
  if (cause instanceof ZodError) {
    expect(cause.issues.map((issue) => issue.message)).toContain(
      'Envie ao menos um campo para atualizar',
    )
  }
}

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  configureApiToken(null)
  setUnauthorizedHandler(null)
})

describe('listUsers', () => {
  it('faz GET /users e retorna a lista validada', async () => {
    const calls = mockAdapter([validUser])

    const result = await listUsers()

    expect(result).toEqual([validUser])
    expect(calls).toHaveLength(1)
    expectRequest(calls[0], 'get', '/users')
    expect(calls[0].data).toBeUndefined()
  })

  it('rejeita resposta inválida preservando o erro do Zod em cause', async () => {
    mockAdapter([{ ...validUser, situacao: 'pendente' }])

    await expectParseRejection(listUsers(), 'Resposta de listagem de usuários inválida')
  })
})

describe('createUser', () => {
  it('faz POST /users com payload exato e normalizado', async () => {
    const calls = mockAdapter(validUser, 201)

    const result = await createUser({
      nome: '  Ana Souza  ',
      email: '  ANA@PSICOGESTAO.COM  ',
      perfil_id: 2,
      senha: 'Senha@123',
    })

    expect(result).toEqual(validUser)
    expect(calls).toHaveLength(1)
    expectRequest(calls[0], 'post', '/users')

    const body = readBody(calls[0])
    expect(body).toEqual({
      nome: 'Ana Souza',
      email: 'ana@psicogestao.com',
      perfil_id: 2,
      senha: 'Senha@123',
    })
    expect(Object.keys(body)).toEqual(['nome', 'email', 'perfil_id', 'senha'])
  })

  it.each([
    ['senha menor que 8', { ...validCreateInput(), senha: 'Curta1' }],
    ['e-mail inválido', { ...validCreateInput(), email: 'invalido' }],
    ['perfil_id inválido (zero)', { ...validCreateInput(), perfil_id: 0 }],
    ['perfil_id inválido (fracionário)', { ...validCreateInput(), perfil_id: 1.5 }],
    ['campo extra situacao', { ...validCreateInput(), situacao: 'inativo' }],
  ])('não dispara requisição quando %s', async (_label, input) => {
    const calls = mockAdapter(validUser, 201)

    await expect(createUser(input as UserCreateInput)).rejects.toThrow('Dados de usuário inválidos')
    expect(calls).toHaveLength(0)
  })

  it('rejeita resposta inválida preservando o erro do Zod em cause', async () => {
    mockAdapter({ ...validUser, perfil: 'admin' }, 201)

    await expectParseRejection(createUser(validCreateInput()), 'Resposta de usuário inválida')
  })
})

describe('updateUser', () => {
  it('faz PATCH /users/:id com um campo', async () => {
    const calls = mockAdapter({ ...validUser, situacao: 'bloqueado' })

    const result = await updateUser(7, { situacao: 'bloqueado' })

    expect(result.situacao).toBe('bloqueado')
    expect(calls).toHaveLength(1)
    expectRequest(calls[0], 'patch', '/users/7')
    expect(readBody(calls[0])).toEqual({ situacao: 'bloqueado' })
  })

  it('envia payload exato com múltiplos campos normalizados', async () => {
    const calls = mockAdapter(validUser)

    await updateUser(7, {
      nome: '  Carla Mendes ',
      email: ' CARLA@EXAMPLE.COM ',
      perfil_id: 3,
      situacao: 'inativo',
    })

    expect(calls).toHaveLength(1)
    expectRequest(calls[0], 'patch', '/users/7')

    const body = readBody(calls[0])
    expect(body).toEqual({
      nome: 'Carla Mendes',
      email: 'carla@example.com',
      perfil_id: 3,
      situacao: 'inativo',
    })
    expect(Object.keys(body)).toEqual(['nome', 'email', 'perfil_id', 'situacao'])
  })

  it('omite campos undefined do payload', async () => {
    const calls = mockAdapter(validUser)

    await updateUser(7, {
      nome: undefined,
      email: undefined,
      perfil_id: undefined,
      situacao: 'ativo',
    })

    expect(calls).toHaveLength(1)

    const body = readBody(calls[0])
    expect(body).toEqual({ situacao: 'ativo' })
    expect(Object.keys(body)).toEqual(['situacao'])
  })

  it.each([0, -1, 1.5, Number.NaN])('não dispara requisição com id inválido: %s', async (id) => {
    const calls = mockAdapter(validUser)

    await expect(updateUser(id, { nome: 'Ana Souza' })).rejects.toThrow('ID de usuário inválido')
    expect(calls).toHaveLength(0)
  })

  it.each([
    ['objeto vazio', {}],
    [
      'todos os campos undefined',
      { nome: undefined, email: undefined, perfil_id: undefined, situacao: undefined },
    ],
  ])('rejeita %s e não dispara requisição', async (_label, input) => {
    const calls = mockAdapter(validUser)

    await expectEmptyUpdateRejection(input as UserUpdateInput)
    expect(calls).toHaveLength(0)
  })

  it.each([
    ['senha', { nome: 'Ana Souza', senha: 'Senha@123' }],
    ['campo extra', { situacao: 'ativo', origem: 'admin' }],
  ])('rejeita %s na atualização e não dispara requisição', async (_label, input) => {
    const calls = mockAdapter(validUser)

    await expect(updateUser(7, input as UserUpdateInput)).rejects.toThrow(
      'Dados de atualização do usuário inválidos',
    )
    expect(calls).toHaveLength(0)
  })

  it('rejeita resposta inválida preservando o erro do Zod em cause', async () => {
    mockAdapter({ ...validUser, situacao: 'pendente' })

    await expectParseRejection(
      updateUser(7, { situacao: 'bloqueado' }),
      'Resposta de usuário inválida',
    )
  })
})

describe('propagação de erros HTTP', () => {
  it('propaga o AxiosError original sem normalização', async () => {
    const config = { headers: {} } as InternalAxiosRequestConfig
    const response = {
      data: { error: { code: 'CONFLICT', message: 'E-mail já cadastrado' } },
      status: 409,
      statusText: 'Conflict',
      headers: {},
      config,
    } as AxiosResponse
    const axiosError = new AxiosError(
      'Request failed with status code 409',
      'ERR_BAD_REQUEST',
      config,
      undefined,
      response,
    )

    apiClient.defaults.adapter = (async () => {
      throw axiosError
    }) as unknown as typeof apiClient.defaults.adapter

    await expect(createUser(validCreateInput())).rejects.toBe(axiosError)
  })
})
