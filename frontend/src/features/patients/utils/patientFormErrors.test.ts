import { describe, expect, it } from 'vitest'
import {
  friendlyPatientFormError,
  friendlyPatientSituationError,
} from './patientFormErrors'

function apiError(code: string) {
  return { error: { code, message: 'Falha na requisição' } }
}

describe('friendlyPatientSituationError', () => {
  it('exibe mensagem específica para erro de validação', () => {
    expect(friendlyPatientSituationError(apiError('VALIDATION_ERROR'))).toBe(
      'Não foi possível alterar a situação. Confira os dados e tente novamente.',
    )
  })

  it('exibe mensagem específica para acesso negado', () => {
    expect(friendlyPatientSituationError(apiError('FORBIDDEN'))).toBe(
      'Você não tem permissão para alterar a situação deste paciente.',
    )
  })

  it('exibe mensagem específica para paciente não encontrado', () => {
    expect(friendlyPatientSituationError(apiError('NOT_FOUND'))).toBe(
      'Paciente não encontrado ou fora do seu acesso.',
    )
  })

  it('usa mensagem genérica para erro interno e erro de rede', () => {
    expect(friendlyPatientSituationError(apiError('INTERNAL_ERROR'))).toBe(
      'Não foi possível alterar a situação. Tente novamente.',
    )
    expect(friendlyPatientSituationError(apiError('NETWORK_ERROR'))).toBe(
      'Não foi possível alterar a situação. Tente novamente.',
    )
  })

  it('não produz mensagem local para erros de autenticação', () => {
    expect(friendlyPatientSituationError(apiError('UNAUTHORIZED'))).toBe('')
    expect(friendlyPatientSituationError(apiError('INVALID_TOKEN'))).toBe('')
    expect(friendlyPatientSituationError(apiError('TOKEN_EXPIRED'))).toBe('')
  })

  it('mantém o comportamento existente das mensagens de formulário', () => {
    expect(friendlyPatientFormError(apiError('FORBIDDEN'))).toBe(
      'Você não tem permissão para salvar pacientes.',
    )
    expect(friendlyPatientFormError(apiError('NOT_FOUND'))).toBe(
      'Paciente não encontrado. Verifique se o registro ainda está disponível.',
    )
  })
})
