import { apiClient } from '../../../shared/api/client'
import type { AuthResult, LoginCredentials } from '../types/auth'
import { parseAuthResult } from '../utils/session'

export async function loginRequest(credentials: LoginCredentials): Promise<AuthResult> {
  const { data } = await apiClient.post<unknown>('/auth/login', credentials)
  const result = parseAuthResult(data)

  if (!result) {
    throw new Error('Resposta de login inválida')
  }

  return result
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post('/auth/logout')
}
