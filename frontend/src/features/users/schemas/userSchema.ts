import { z } from 'zod'
import {
  userEmailSchema,
  userNameSchema,
  userPasswordSchema,
  userProfileIdSchema,
  userProfileSchema,
  userSituationSchema,
} from './userFieldRules'

const isoDateLike = z.string().min(1)

export const userSchema = z.object({
  id: z.number().int().positive(),
  nome: z.string().min(1),
  email: z.string().min(1),
  perfil_id: z.number().int().positive(),
  perfil: userProfileSchema,
  situacao: userSituationSchema,
  ultimo_login: z.string().nullable(),
  criado_em: isoDateLike,
  atualizado_em: isoDateLike,
})

export const userListSchema = z.array(userSchema)

export const userCreateSchema = z
  .object({
    nome: userNameSchema,
    email: userEmailSchema,
    perfil_id: userProfileIdSchema,
    senha: userPasswordSchema,
  })
  .strict()

export const userUpdateSchema = z
  .object({
    nome: userNameSchema.optional(),
    email: userEmailSchema.optional(),
    perfil_id: userProfileIdSchema.optional(),
    situacao: userSituationSchema.optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Envie ao menos um campo para atualizar',
  })

export type UserApiResponse = z.infer<typeof userSchema>
export type UserCreateValues = z.infer<typeof userCreateSchema>
export type UserUpdateValues = z.infer<typeof userUpdateSchema>
