import { describe, expect, it } from 'vitest'
import {
  friendlyUserFormError,
  friendlyUsersListError,
  friendlyUserSituationError,
} from './userErrors'

function apiError(code: string, message = 'Falha na requisição') {
  return { error: { code, message } }
}

const mappedErrors: ReadonlyArray<readonly [string, string]> = [
  ['VALIDATION_ERROR', 'Confira os campos e tente novamente.'],
  ['CONFLICT', 'E-mail já cadastrado.'],
  ['INVALID_REFERENCE', 'Perfil selecionado não existe.'],
  [
    'NOT_FOUND',
    'Usuário não encontrado. Verifique se o registro ainda está disponível.',
  ],
  ['FORBIDDEN', 'Você não tem permissão para realizar esta ação.'],
  ['NETWORK_ERROR', 'Não foi possível conectar ao servidor. Tente novamente.'],
  [
    'INTERNAL_ERROR',
    'O servidor não conseguiu processar a solicitação. Tente novamente.',
  ],
]

describe('códigos de erro mapeados', () => {
  it.each(mappedErrors)('%s', (code, message) => {
    const error = apiError(code)

    expect(friendlyUsersListError(error)).toBe(message)
    expect(friendlyUserFormError(error)).toBe(message)
    expect(friendlyUserSituationError(error)).toBe(message)
  })
})

describe('erros de autenticação', () => {
  it.each(['UNAUTHORIZED', 'INVALID_TOKEN', 'TOKEN_EXPIRED'])(
    '%s não gera mensagem local nas mutações',
    (code) => {
      const error = apiError(code)

      expect(friendlyUserFormError(error)).toBe('')
      expect(friendlyUserSituationError(error)).toBe('')
    },
  )

  it('mantém a mensagem normalizada na listagem', () => {
    expect(friendlyUsersListError(apiError('UNAUTHORIZED', 'Sessão expirada'))).toBe(
      'Sessão expirada',
    )
  })
})

describe('fallback', () => {
  it('usa a mensagem normalizada para códigos não mapeados', () => {
    const error = apiError('OTHER', 'Mensagem da API')

    expect(friendlyUsersListError(error)).toBe('Mensagem da API')
    expect(friendlyUserFormError(error)).toBe('Mensagem da API')
    expect(friendlyUserSituationError(error)).toBe('Mensagem da API')
  })

  it('usa mensagem genérica quando não há mensagem normalizada', () => {
    const error = apiError('OTHER', '')

    expect(friendlyUsersListError(error)).toBe(
      'Não foi possível carregar os usuários. Tente novamente.',
    )
    expect(friendlyUserFormError(error)).toBe(
      'Não foi possível salvar os dados do usuário. Tente novamente.',
    )
    expect(friendlyUserSituationError(error)).toBe(
      'Não foi possível alterar a situação. Tente novamente.',
    )
  })
})
