import { AxiosError } from 'axios'

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export interface NormalizedApiError {
  code: string
  message: string
  status?: number
  details?: unknown
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!value || typeof value !== 'object') return false

  const candidate = value as { error?: unknown }
  if (!candidate.error || typeof candidate.error !== 'object') return false

  const error = candidate.error as { code?: unknown; message?: unknown }
  return typeof error.code === 'string' && typeof error.message === 'string'
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (error instanceof AxiosError) {
    const status = error.response?.status
    const data: unknown = error.response?.data

    if (isApiErrorBody(data)) {
      return {
        code: data.error.code,
        message: data.error.message,
        status,
        ...(data.error.details !== undefined ? { details: data.error.details } : {}),
      }
    }

    return {
      code: 'NETWORK_ERROR',
      message: error.message || 'Não foi possível comunicar com o servidor.',
      status,
    }
  }

  if (isApiErrorBody(error)) {
    return {
      code: error.error.code,
      message: error.error.message,
      ...(error.error.details !== undefined ? { details: error.error.details } : {}),
    }
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'Ocorreu um erro inesperado.',
  }
}
