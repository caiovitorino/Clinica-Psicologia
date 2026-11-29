import { z } from 'zod'
import { PATIENT_SITUACOES } from '../types/patient'
import { normalizeNullableText } from '../utils/patientFormat'
import {
  PATIENT_CONTACT_MAX_LENGTH,
  PATIENT_DATE_ONLY_MESSAGE,
  PATIENT_DATE_ONLY_PATTERN,
  PATIENT_EMAIL_INVALID_MESSAGE,
  PATIENT_EMAIL_MAX_LENGTH,
  PATIENT_NAME_MAX_LENGTH,
  PATIENT_NAME_MAX_MESSAGE,
  PATIENT_NAME_MIN_LENGTH,
  PATIENT_NAME_MIN_MESSAGE,
  PATIENT_PHONE_MAX_LENGTH,
  patientMaxLengthMessage,
} from './patientFieldRules'

const isoDateLike = z.string().min(1)
const dateOnly = z.string().regex(PATIENT_DATE_ONLY_PATTERN, PATIENT_DATE_ONLY_MESSAGE)

function preprocessNullableText(value: unknown): unknown {
  return typeof value === 'string' ? normalizeNullableText(value) : value
}

function optionalNullableText(max?: number) {
  let schema = z.string().trim()
  if (max !== undefined) {
    schema = schema.max(max, patientMaxLengthMessage(max))
  }

  return z.preprocess(preprocessNullableText, schema.nullable().optional())
}

const optionalNullableEmail = z.preprocess(
  preprocessNullableText,
  z
    .string()
    .trim()
    .toLowerCase()
    .email(PATIENT_EMAIL_INVALID_MESSAGE)
    .max(PATIENT_EMAIL_MAX_LENGTH, patientMaxLengthMessage(PATIENT_EMAIL_MAX_LENGTH))
    .nullable()
    .optional(),
)

const nomeSchema = z
  .string()
  .trim()
  .min(PATIENT_NAME_MIN_LENGTH, PATIENT_NAME_MIN_MESSAGE)
  .max(PATIENT_NAME_MAX_LENGTH, PATIENT_NAME_MAX_MESSAGE)

export const patientSchema = z.object({
  id: z.number().int().positive(),
  nome: z.string().min(1),
  email: z.string().nullable(),
  telefone: z.string().nullable(),
  data_nascimento: isoDateLike,
  contato_emergencia: z.string().nullable(),
  observacoes_administrativas: z.string().nullable(),
  situacao: z.enum(PATIENT_SITUACOES),
  criado_em: isoDateLike,
  atualizado_em: isoDateLike,
})

export const patientListSchema = z.array(patientSchema)

export const patientCreateSchema = z.object({
  nome: nomeSchema,
  email: optionalNullableEmail,
  telefone: optionalNullableText(PATIENT_PHONE_MAX_LENGTH),
  data_nascimento: dateOnly,
  contato_emergencia: optionalNullableText(PATIENT_CONTACT_MAX_LENGTH),
  observacoes_administrativas: optionalNullableText(),
})

export const patientUpdateSchema = z
  .object({
    nome: nomeSchema.optional(),
    email: optionalNullableEmail,
    telefone: optionalNullableText(20),
    data_nascimento: dateOnly.optional(),
    contato_emergencia: optionalNullableText(150),
    observacoes_administrativas: optionalNullableText(),
    situacao: z.enum(PATIENT_SITUACOES).optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Envie ao menos um campo para atualizar',
  })

export type PatientCreateValues = z.infer<typeof patientCreateSchema>
export type PatientUpdateValues = z.infer<typeof patientUpdateSchema>
