import { useQuery } from '@tanstack/react-query'
import { listUsers } from '../api/usersApi'

export const userKeys = {
  all: ['users'] as const,
  list: () => ['users', 'list'] as const,
}

export function useUsers() {
  return useQuery({
    queryKey: userKeys.list(),
    queryFn: () => listUsers(),
  })
}
