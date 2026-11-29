import { PROFILE_LABELS } from '../../auth/permissions'
import type { UserProfileOption } from '../components/UserForm'
import type { ProfileCatalogItem } from '../schemas/profileSchema'

export function toUserProfileOptions(profiles: ProfileCatalogItem[]): UserProfileOption[] {
  return profiles.map((profile) => ({
    value: profile.id,
    label: PROFILE_LABELS[profile.nome],
  }))
}
