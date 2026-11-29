import { normalizeApiError } from '../../../shared/api/errors'

const GENERIC_MESSAGE = 'Não foi possível entrar. Tente novamente.'

export function friendlyAuthError(error: unknown): string {
  const normalized = normalizeApiError(error)

  switch (normalized.code) {
    case 'INVALID_CREDENTIALS':
      return 'E-mail ou senha incorretos.'
    case 'ACCESS_DENIED':
      return 'Este usuário não está autorizado a acessar o sistema.'
    case 'VALIDATION_ERROR':
      return 'Verifique os dados informados.'
    case 'NETWORK_ERROR':
      return 'Não foi possível conectar ao servidor. Tente novamente.'
    case 'INTERNAL_ERROR':
      return 'O servidor não conseguiu processar a solicitação. Tente novamente.'
    default:
      return GENERIC_MESSAGE
  }
}
