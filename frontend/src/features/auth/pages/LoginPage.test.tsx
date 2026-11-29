import userEvent from '@testing-library/user-event'
import { render, screen } from '@testing-library/react'
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '../types/auth'
import { LoginPage } from './LoginPage'

const authMock = vi.hoisted(() => ({ login: vi.fn() }))

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: null,
    token: null,
    isLoading: false,
    isAuthenticated: false,
    isLoggingOut: false,
    login: authMock.login,
    logout: vi.fn(),
  }),
}))

const adminUser: AuthUser = {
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

function apiError(code: string, status: number): AxiosError {
  const config = { headers: {} } as InternalAxiosRequestConfig
  const response = {
    data: { error: { code, message: 'Erro da API' } },
    status,
    statusText: '',
    headers: {},
    config,
  } as AxiosResponse

  return new AxiosError('Erro da API', 'ERR_BAD_REQUEST', config, undefined, response)
}

function renderLogin(state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state }]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<p>Painel inicial</p>} />
        <Route path="/patients" element={<p>Pacientes</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/e-mail/i), 'admin@psicogestao.com')
  await user.type(screen.getByLabelText('Senha', { exact: true }), 'Senha@123')
}

describe('LoginPage', () => {
  beforeEach(() => {
    authMock.login.mockReset()
  })

  it('renderiza e-mail, senha e botão de entrada', () => {
    renderLogin()

    expect(screen.getByLabelText(/e-mail/i)).toBeInTheDocument()
    expect(screen.getByLabelText('Senha', { exact: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /entrar/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bem-vindo' })).toBeInTheDocument()
  })

  it('valida o formato do e-mail', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/e-mail/i), 'invalido')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    expect(await screen.findByText('Informe um e-mail válido')).toBeInTheDocument()
    expect(authMock.login).not.toHaveBeenCalled()
  })

  it('exige a senha', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/e-mail/i), 'admin@psicogestao.com')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    expect(await screen.findByText('Informe a senha')).toBeInTheDocument()
    expect(authMock.login).not.toHaveBeenCalled()
  })

  it('alterna a visibilidade da senha', async () => {
    const user = userEvent.setup()
    renderLogin()
    const passwordInput = screen.getByLabelText('Senha', { exact: true })

    expect(passwordInput).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }))
    expect(passwordInput).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Ocultar senha' }))
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('mostra carregamento, envia as credenciais e redireciona após o login', async () => {
    const user = userEvent.setup()
    let resolveLogin!: (value: AuthUser) => void
    authMock.login.mockImplementation(
      () =>
        new Promise<AuthUser>((resolve) => {
          resolveLogin = resolve
        }),
    )
    renderLogin()

    await user.type(screen.getByLabelText(/e-mail/i), ' ADMIN@PSICOGESTAO.COM ')
    await user.type(screen.getByLabelText('Senha', { exact: true }), 'Senha@123')
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    expect(screen.getByRole('button', { name: /entrando/i })).toBeInTheDocument()

    resolveLogin(adminUser)

    expect(await screen.findByText('Painel inicial')).toBeInTheDocument()
    expect(authMock.login).toHaveBeenCalledWith({
      email: 'admin@psicogestao.com',
      senha: 'Senha@123',
    })
  })

  it('retorna para a rota originalmente solicitada', async () => {
    const user = userEvent.setup()
    authMock.login.mockResolvedValue(adminUser)
    renderLogin({ from: '/patients' })

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    expect(await screen.findByText('Pacientes')).toBeInTheDocument()
  })

  it('mostra erro de credenciais inválidas', async () => {
    const user = userEvent.setup()
    authMock.login.mockRejectedValue(apiError('INVALID_CREDENTIALS', 401))
    renderLogin()

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeInTheDocument()
  })

  it('mostra erro de usuário bloqueado ou inativo', async () => {
    const user = userEvent.setup()
    authMock.login.mockRejectedValue(apiError('ACCESS_DENIED', 403))
    renderLogin()

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    expect(
      await screen.findByText('Este usuário não está autorizado a acessar o sistema.'),
    ).toBeInTheDocument()
  })

  it('mostra erro de conexão', async () => {
    const user = userEvent.setup()
    authMock.login.mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))
    renderLogin()

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /entrar/i }))

    expect(
      await screen.findByText('Não foi possível conectar ao servidor. Tente novamente.'),
    ).toBeInTheDocument()
  })
})
