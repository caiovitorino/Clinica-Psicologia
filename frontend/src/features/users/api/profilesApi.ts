import { apiClient } from '../../../shared/api/client'
import { profileListSchema, type ProfileCatalogItem } from '../schemas/profileSchema'

function parseProfileList(data: unknown): ProfileCatalogItem[] {
  const parsed = profileListSchema.safeParse(data)

  if (!parsed.success) {
    throw new Error('Resposta de catálogo de perfis inválida', { cause: parsed.error })
  }

  return parsed.data
}

export async function getProfiles(): Promise<ProfileCatalogItem[]> {
  const { data } = await apiClient.get<unknown>('/profiles')

  return parseProfileList(data)
}
