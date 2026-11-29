import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient, configureApiToken, setUnauthorizedHandler } from './client'

const originalAdapter = apiClient.defaults.adapter

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  configureApiToken(null)
  setUnauthorizedHandler(null)
})

describe('apiClient', () => {
  it('anexa o token Bearer e o remove quando a sessão é limpa', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }))
    apiClient.defaults.adapter = adapter as unknown as typeof apiClient.defaults.adapter

    configureApiToken('abc123')
    await apiClient.get('/teste')

    expect(adapter.mock.calls[0][0].headers.Authorization).toBe('Bearer abc123')

    configureApiToken(null)
    await apiClient.get('/teste')

    expect(adapter.mock.calls[1][0].headers.Authorization).toBeUndefined()
  })

  it('não aciona o handler de 401 em requisição sem autenticação', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    configureApiToken(null)

    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      const response = {
        data: { error: { code: 'INVALID_CREDENTIALS', message: 'Credenciais inválidas' } },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      } as AxiosResponse
      throw new AxiosError('Credenciais inválidas', 'ERR_BAD_REQUEST', config, undefined, response)
    }) as typeof apiClient.defaults.adapter

    await expect(apiClient.post('/auth/login')).rejects.toBeInstanceOf(AxiosError)
    expect(handler).not.toHaveBeenCalled()
  })
})
