import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '../../../shared/api/client'
import { useAuth } from '../hooks/useAuth'
import type { AuthUser } from '../types/auth'
import { SESSION_STORAGE_KEY } from '../utils/session'
import { AuthProvider } from './AuthContext'

const authApiMock = vi.hoisted(() => ({ loginRequest: vi.fn(), logoutRequest: vi.fn() }))

vi.mock('../api/authApi', () => ({
  loginRequest: authApiMock.loginRequest,
  logoutRequest: authApiMock.logoutRequest,
}))

const user: AuthUser = {
  id: 1,
  nome: 'Administrador Geral',
  email: 'admin@psicogestao.com',
  perfil_id: 1,
  perfil: 'administrador',
  situacao: 'ativo',
  ultimo_login: null,
  criado_em: '2026-11-29T00:00:00.000Z',
  atualizado_em: '2026-11-29T00:00:00.000Z',
}

const validSession = { token: 'token-valido', usuario: user }

function Probe() {
  const { user: currentUser, token, isAuthenticated, login, logout } = useAuth()

  return (
    <div>
      <p data-testid="nome">{currentUser?.nome ?? 'anonimo'}</p>
      <p data-testid="token">{token ?? 'sem-token'}</p>
      <p data-testid="autenticado">{String(isAuthenticated)}</p>
      <button
        type="button"
        onClick={() => {
          void login({ email: 'admin@psicogestao.com', senha: 'Senha@123' })
        }}
      >
        Entrar
      </button>
      <button
        type="button"
        onClick={() => {
          void logout()
        }}
      >
        Sair
      </button>
      <button
        type="button"
        onClick={() => {
          void apiClient.get('/protegido').catch(() => undefined)
        }}
      >
        Chamar API
      </button>
    </div>
  )
}

function renderWithRoutes(path = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/dashboard"
          element={
            <AuthProvider>
              <Probe />
            </AuthProvider>
          }
        />
        <Route path="/login" element={<p>Tela de login</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const originalAdapter = apiClient.defaults.adapter

describe('AuthContext', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    authApiMock.loginRequest.mockReset()
    authApiMock.logoutRequest.mockReset()
    apiClient.defaults.adapter = originalAdapter
  })

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
  })

  it('restaura uma sessão válida do sessionStorage', async () => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(validSession))

    renderWithRoutes()

    expect(await screen.findByTestId('nome')).toHaveTextContent('Administrador Geral')
    expect(screen.getByTestId('token')).toHaveTextContent('token-valido')
    expect(screen.getByTestId('autenticado')).toHaveTextContent('true')
  })

  it('descarta uma sessão estruturalmente inválida', async () => {
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ token: 'x', usuario: { perfil: 'desconhecido' } }),
    )

    renderWithRoutes()

    expect(await screen.findByTestId('nome')).toHaveTextContent('anonimo')
    expect(screen.getByTestId('autenticado')).toHaveTextContent('false')
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('salva a sessão após login sem armazenar senha', async () => {
    const userInteraction = userEvent.setup()
    authApiMock.loginRequest.mockResolvedValue({ token: 'novo-token', tipo: 'Bearer', usuario: user })
    renderWithRoutes()

    await userInteraction.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByTestId('token')).toHaveTextContent('novo-token')
    const stored = window.sessionStorage.getItem(SESSION_STORAGE_KEY) ?? ''
    expect(stored).toContain('novo-token')
    expect(stored).not.toContain('senha')
  })

  it('envia logout e limpa a sessão', async () => {
    const userInteraction = userEvent.setup()
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(validSession))
    authApiMock.logoutRequest.mockResolvedValue(undefined)
    renderWithRoutes()

    await userInteraction.click(screen.getByRole('button', { name: 'Sair' }))

    expect(await screen.findByText('Tela de login')).toBeInTheDocument()
    expect(authApiMock.logoutRequest).toHaveBeenCalledTimes(1)
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('limpa a sessão mesmo se a API de logout falhar', async () => {
    const userInteraction = userEvent.setup()
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(validSession))
    authApiMock.logoutRequest.mockRejectedValue(new Error('API indisponível'))
    renderWithRoutes()

    await userInteraction.click(screen.getByRole('button', { name: 'Sair' }))

    expect(await screen.findByText('Tela de login')).toBeInTheDocument()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })

  it('limpa a sessão e redireciona em resposta 401 autenticada', async () => {
    const userInteraction = userEvent.setup()
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(validSession))

    apiClient.defaults.adapter = (async (config: InternalAxiosRequestConfig) => {
      const response = {
        data: { error: { code: 'TOKEN_EXPIRED', message: 'Token expirado' } },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      } as AxiosResponse
      throw new AxiosError('Token expirado', 'ERR_BAD_REQUEST', config, undefined, response)
    }) as typeof apiClient.defaults.adapter

    renderWithRoutes()
    await screen.findByTestId('token')

    await userInteraction.click(screen.getByRole('button', { name: 'Chamar API' }))

    expect(await screen.findByText('Tela de login')).toBeInTheDocument()
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull()
  })
})
