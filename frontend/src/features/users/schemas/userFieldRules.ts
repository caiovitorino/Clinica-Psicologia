import { z } from 'zod'
import { PERFIS, SITUACOES } from '../../auth/types/auth'

export const USER_NAME_MIN_LENGTH = 2
export const USER_NAME_MAX_LENGTH = 150
export const USER_EMAIL_MAX_LENGTH = 150
export const USER_PASSWORD_MIN_LENGTH = 8

export const USER_NAME_MIN_MESSAGE = `Nome deve ter ao menos ${USER_NAME_MIN_LENGTH} caracteres`
export const USER_NAME_MAX_MESSAGE = `Nome deve ter no máximo ${USER_NAME_MAX_LENGTH} caracteres`
export const USER_EMAIL_INVALID_MESSAGE = 'Informe um e-mail válido'
export const USER_EMAIL_MAX_MESSAGE = `E-mail deve ter no máximo ${USER_EMAIL_MAX_LENGTH} caracteres`
export const USER_PASSWORD_MIN_MESSAGE = `Senha deve ter ao menos ${USER_PASSWORD_MIN_LENGTH} caracteres`
export const USER_PROFILE_ID_INTEGER_MESSAGE = 'ID de perfil deve ser um inteiro'
export const USER_PROFILE_ID_POSITIVE_MESSAGE = 'ID de perfil deve ser positivo'

export const userNameSchema = z
  .string()
  .trim()
  .min(USER_NAME_MIN_LENGTH, USER_NAME_MIN_MESSAGE)
  .max(USER_NAME_MAX_LENGTH, USER_NAME_MAX_MESSAGE)

export const userEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email(USER_EMAIL_INVALID_MESSAGE)
  .max(USER_EMAIL_MAX_LENGTH, USER_EMAIL_MAX_MESSAGE)

export const userProfileIdSchema = z.coerce
  .number()
  .int(USER_PROFILE_ID_INTEGER_MESSAGE)
  .positive(USER_PROFILE_ID_POSITIVE_MESSAGE)

export const userPasswordSchema = z
  .string()
  .min(USER_PASSWORD_MIN_LENGTH, USER_PASSWORD_MIN_MESSAGE)

export const userProfileSchema = z.enum(PERFIS)
export const userSituationSchema = z.enum(SITUACOES)
