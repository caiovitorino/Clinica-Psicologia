import { normalizeApiError } from '../../../shared/api/errors'

const GENERIC_MESSAGE = 'Não foi possível salvar os dados do paciente. Tente novamente.'
const GENERIC_LOAD_MESSAGE = 'Não foi possível carregar o paciente. Tente novamente.'
const NOT_FOUND_MESSAGE =
  'Paciente não encontrado. Verifique se o registro ainda está disponível.'
const SITUATION_GENERIC_MESSAGE = 'Não foi possível alterar a situação. Tente novamente.'
const SITUATION_VALIDATION_MESSAGE =
  'Não foi possível alterar a situação. Confira os dados e tente novamente.'
const SITUATION_FORBIDDEN_MESSAGE =
  'Você não tem permissão para alterar a situação deste paciente.'
const SITUATION_NOT_FOUND_MESSAGE = 'Paciente não encontrado ou fora do seu acesso.'

export function friendlyPatientFormError(error: unknown): string {
  const normalized = normalizeApiError(error)

  switch (normalized.code) {
    case 'FORBIDDEN':
      return 'Você não tem permissão para salvar pacientes.'
    case 'NETWORK_ERROR':
      return 'Não foi possível conectar ao servidor. Tente novamente.'
    case 'INTERNAL_ERROR':
      return 'O servidor não conseguiu salvar o paciente. Tente novamente.'
    case 'VALIDATION_ERROR':
      return normalized.message || 'Confira os campos e tente novamente.'
    case 'NOT_FOUND':
      return NOT_FOUND_MESSAGE
    default:
      return normalized.message || GENERIC_MESSAGE
  }
}

export function friendlyPatientLoadError(error: unknown): string {
  const normalized = normalizeApiError(error)

  switch (normalized.code) {
    case 'FORBIDDEN':
      return 'Você não tem permissão para visualizar este paciente.'
    case 'NETWORK_ERROR':
      return 'Não foi possível conectar ao servidor. Tente novamente.'
    case 'INTERNAL_ERROR':
      return 'O servidor não conseguiu carregar o paciente. Tente novamente.'
    case 'VALIDATION_ERROR':
      return normalized.message || 'Não foi possível carregar o paciente. Tente novamente.'
    case 'NOT_FOUND':
      return NOT_FOUND_MESSAGE
    default:
      return normalized.message || GENERIC_LOAD_MESSAGE
  }
}

export function friendlyPatientSituationError(error: unknown): string {
  const normalized = normalizeApiError(error)

  switch (normalized.code) {
    case 'VALIDATION_ERROR':
      return SITUATION_VALIDATION_MESSAGE
    case 'FORBIDDEN':
      return SITUATION_FORBIDDEN_MESSAGE
    case 'NOT_FOUND':
      return SITUATION_NOT_FOUND_MESSAGE
    case 'UNAUTHORIZED':
    case 'INVALID_TOKEN':
    case 'TOKEN_EXPIRED':
      return ''
    case 'NETWORK_ERROR':
    case 'INTERNAL_ERROR':
    default:
      return SITUATION_GENERIC_MESSAGE
  }
}
