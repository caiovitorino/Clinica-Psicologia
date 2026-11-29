import { normalizeApiError } from '../../../shared/api/errors'

const GENERIC_MESSAGE = 'Não foi possível carregar os pacientes. Tente novamente.'

export function friendlyPatientsError(error: unknown): string {
  const normalized = normalizeApiError(error)

  switch (normalized.code) {
    case 'FORBIDDEN':
      return 'Você não tem permissão para visualizar estes pacientes.'
    case 'NETWORK_ERROR':
      return 'Não foi possível conectar ao servidor. Tente novamente.'
    case 'INTERNAL_ERROR':
      return 'O servidor não conseguiu carregar os pacientes. Tente novamente.'
    case 'VALIDATION_ERROR':
      return 'A lista de pacientes não pôde ser carregada. Tente novamente.'
    case 'NOT_FOUND':
      return 'Não foi possível encontrar a lista de pacientes.'
    default:
      return normalized.message || GENERIC_MESSAGE
  }
}
