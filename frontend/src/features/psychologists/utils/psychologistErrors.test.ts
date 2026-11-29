import { describe, expect, it } from 'vitest'
import {
  friendlyPsychologistFormError,
  friendlyPsychologistsListError,
} from './psychologistErrors'

function apiError(code: string, message = 'Falha na requisição') {
  return { error: { code, message } }
}

describe('friendlyPsychologistsListError', () => {
  it('preserva a mensagem da API em erros de listagem', () => {
    expect(friendlyPsychologistsListError(apiError('FORBIDDEN', 'Acesso negado'))).toBe(
      'Acesso negado',
    )
    expect(friendlyPsychologistsListError(apiError('UNAUTHORIZED', 'Sessão expirada'))).toBe(
      'Sessão expirada',
    )
  })

  it('mapeia erros de infraestrutura', () => {
    expect(friendlyPsychologistsListError(apiError('NETWORK_ERROR'))).toBe(
      'Não foi possível conectar ao servidor. Tente novamente.',
    )
    expect(friendlyPsychologistsListError(apiError('INTERNAL_ERROR'))).toBe(
      'O servidor não conseguiu carregar os psicólogos. Tente novamente.',
    )
  })

  it('usa mensagem genérica quando a API não informa uma', () => {
    expect(friendlyPsychologistsListError(apiError('OTHER', ''))).toBe(
      'Não foi possível carregar os psicólogos. Tente novamente.',
    )
  })
})

describe('friendlyPsychologistFormError', () => {
  it('preserva mensagens distintas de conflito', () => {
    expect(
      friendlyPsychologistFormError(apiError('CONFLICT', 'Usuário já cadastrado como psicólogo')),
    ).toBe('Usuário já cadastrado como psicólogo')
    expect(friendlyPsychologistFormError(apiError('CONFLICT', 'CRP já cadastrado'))).toBe(
      'CRP já cadastrado',
    )
  })

  it.each(['VALIDATION_ERROR', 'INVALID_DATA', 'NOT_FOUND', 'FORBIDDEN'])(
    'preserva a mensagem da API para %s',
    (code) => {
      expect(friendlyPsychologistFormError(apiError(code))).toBe('Falha na requisição')
    },
  )

  it('mapeia erros de infraestrutura', () => {
    expect(friendlyPsychologistFormError(apiError('NETWORK_ERROR'))).toBe(
      'Não foi possível conectar ao servidor. Tente novamente.',
    )
    expect(friendlyPsychologistFormError(apiError('INTERNAL_ERROR'))).toBe(
      'O servidor não conseguiu cadastrar o psicólogo. Tente novamente.',
    )
  })

  it.each(['UNAUTHORIZED', 'INVALID_TOKEN', 'TOKEN_EXPIRED'])(
    'não exibe mensagem local para %s',
    (code) => {
      expect(friendlyPsychologistFormError(apiError(code, 'Sessão expirada'))).toBe('')
    },
  )

  it('usa mensagem genérica quando a API não informa uma', () => {
    expect(friendlyPsychologistFormError(apiError('OTHER', ''))).toBe(
      'Não foi possível cadastrar o psicólogo. Tente novamente.',
    )
  })
})
