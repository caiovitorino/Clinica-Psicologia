import { normalizeApiError } from '../../../shared/api/errors'

const GENERIC_LIST_MESSAGE = 'Não foi possível carregar os psicólogos. Tente novamente.'
const GENERIC_FORM_MESSAGE = 'Não foi possível cadastrar o psicólogo. Tente novamente.'

const AUTH_CODES = new Set(['UNAUTHORIZED', 'INVALID_TOKEN', 'TOKEN_EXPIRED'])

export function friendlyPsychologistsListError(error: unknown): string {
  const normalized = normalizeApiError(error)

  switch (normalized.code) {
    case 'NETWORK_ERROR':
      return 'Não foi possível conectar ao servidor. Tente novamente.'
    case 'INTERNAL_ERROR':
      return 'O servidor não conseguiu carregar os psicólogos. Tente novamente.'
    default:
      return normalized.message || GENERIC_LIST_MESSAGE
  }
}

export function friendlyPsychologistFormError(error: unknown): string {
  const normalized = normalizeApiError(error)

  if (AUTH_CODES.has(normalized.code)) return ''

  switch (normalized.code) {
    case 'NETWORK_ERROR':
      return 'Não foi possível conectar ao servidor. Tente novamente.'
    case 'INTERNAL_ERROR':
      return 'O servidor não conseguiu cadastrar o psicólogo. Tente novamente.'
    default:
      return normalized.message || GENERIC_FORM_MESSAGE
  }
}
