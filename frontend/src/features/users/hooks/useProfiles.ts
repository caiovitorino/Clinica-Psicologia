import { useQuery } from '@tanstack/react-query'
import { getProfiles } from '../api/profilesApi'

export const profileKeys = {
  all: ['profiles'] as const,
  list: () => ['profiles', 'list'] as const,
}

export function useProfiles() {
  return useQuery({
    queryKey: profileKeys.list(),
    queryFn: () => getProfiles(),
  })
}
