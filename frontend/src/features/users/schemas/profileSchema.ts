import { z } from 'zod'
import { userProfileSchema } from './userFieldRules'

export const profileSchema = z.object({
  id: z.number().int().positive(),
  nome: userProfileSchema,
  descricao: z.string().nullable(),
})

export const profileListSchema = z.array(profileSchema)

export type ProfileCatalogItem = z.infer<typeof profileSchema>
