import { normalizeApiError, type NormalizedApiError } from '../../../shared/api/errors'

const GENERIC_LIST_MESSAGE = 'Não foi possível carregar os usuários. Tente novamente.'
const GENERIC_FORM_MESSAGE = 'Não foi possível salvar os dados do usuário. Tente novamente.'
const GENERIC_SITUATION_MESSAGE = 'Não foi possível alterar a situação. Tente novamente.'

const AUTH_CODES = new Set(['UNAUTHORIZED', 'INVALID_TOKEN', 'TOKEN_EXPIRED'])

function messageFor(
  normalized: NormalizedApiError,
  genericMessage: string,
  ignoreAuthErrors: boolean
): string {
  if (ignoreAuthErrors && AUTH_CODES.has(normalized.code)) return ''

  switch (normalized.code) {
    case 'VALIDATION_ERROR':
      return 'Confira os campos e tente novamente.'
    case 'CONFLICT':
      return 'E-mail já cadastrado.'
    case 'INVALID_REFERENCE':
      return 'Perfil selecionado não existe.'
    case 'NOT_FOUND':
      return 'Usuário não encontrado. Verifique se o registro ainda está disponível.'
    case 'FORBIDDEN':
      return 'Você não tem permissão para realizar esta ação.'
    case 'NETWORK_ERROR':
      return 'Não foi possível conectar ao servidor. Tente novamente.'
    case 'INTERNAL_ERROR':
      return 'O servidor não conseguiu processar a solicitação. Tente novamente.'
    default:
      return normalized.message || genericMessage
  }
}

export function friendlyUsersListError(error: unknown): string {
  return messageFor(normalizeApiError(error), GENERIC_LIST_MESSAGE, false)
}

export function friendlyUserFormError(error: unknown): string {
  return messageFor(normalizeApiError(error), GENERIC_FORM_MESSAGE, true)
}

export function friendlyUserSituationError(error: unknown): string {
  return messageFor(normalizeApiError(error), GENERIC_SITUATION_MESSAGE, true)
}
