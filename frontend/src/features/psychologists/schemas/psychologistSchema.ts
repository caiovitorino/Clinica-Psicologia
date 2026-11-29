import { z } from 'zod'
import { PERFIS, SITUACOES } from '../../auth/types/auth'

const isoDateLike = z.string().min(1)

export const PSYCHOLOGIST_USER_ID_INTEGER_MESSAGE = 'ID de usuário deve ser um inteiro'
export const PSYCHOLOGIST_USER_ID_POSITIVE_MESSAGE = 'ID de usuário deve ser positivo'
export const PSYCHOLOGIST_CRP_REQUIRED_MESSAGE = 'CRP obrigatório'
export const PSYCHOLOGIST_CRP_MAX_LENGTH = 20
export const PSYCHOLOGIST_CRP_MAX_MESSAGE = `CRP deve ter no máximo ${PSYCHOLOGIST_CRP_MAX_LENGTH} caracteres`
export const PSYCHOLOGIST_AREA_MIN_LENGTH = 2
export const PSYCHOLOGIST_AREA_MAX_LENGTH = 100
export const PSYCHOLOGIST_AREA_MIN_MESSAGE = `Área de atuação deve ter ao menos ${PSYCHOLOGIST_AREA_MIN_LENGTH} caracteres`
export const PSYCHOLOGIST_AREA_MAX_MESSAGE = `Área de atuação deve ter no máximo ${PSYCHOLOGIST_AREA_MAX_LENGTH} caracteres`

export const psychologistUserSchema = z.object({
  id: z.number().int().positive(),
  nome: z.string().min(1),
  email: z.string().min(1),
  perfil: z.enum(PERFIS),
  situacao: z.enum(SITUACOES),
})

export const psychologistSchema = z.object({
  id: z.number().int().positive(),
  usuario_id: z.number().int().positive(),
  crp: z.string().min(1),
  area_atuacao: z.string().min(1),
  telefone: z.string().nullable(),
  minibio: z.string().nullable(),
  criado_em: isoDateLike,
  atualizado_em: isoDateLike,
  usuario: psychologistUserSchema,
})

export const psychologistListSchema = z.array(psychologistSchema)

const usuarioIdSchema = z.coerce
  .number({ error: PSYCHOLOGIST_USER_ID_INTEGER_MESSAGE })
  .int(PSYCHOLOGIST_USER_ID_INTEGER_MESSAGE)
  .positive(PSYCHOLOGIST_USER_ID_POSITIVE_MESSAGE)

const crpSchema = z
  .string()
  .trim()
  .min(1, PSYCHOLOGIST_CRP_REQUIRED_MESSAGE)
  .max(PSYCHOLOGIST_CRP_MAX_LENGTH, PSYCHOLOGIST_CRP_MAX_MESSAGE)

const areaAtuacaoSchema = z
  .string()
  .trim()
  .min(PSYCHOLOGIST_AREA_MIN_LENGTH, PSYCHOLOGIST_AREA_MIN_MESSAGE)
  .max(PSYCHOLOGIST_AREA_MAX_LENGTH, PSYCHOLOGIST_AREA_MAX_MESSAGE)

export const psychologistCreateSchema = z
  .object({
    usuario_id: usuarioIdSchema,
    crp: crpSchema,
    area_atuacao: areaAtuacaoSchema,
  })
  .strict()

export type PsychologistApiResponse = z.infer<typeof psychologistSchema>
export type PsychologistCreateValues = z.infer<typeof psychologistCreateSchema>
