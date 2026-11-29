import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createUser as createUserRequest,
  updateUser as updateUserRequest,
} from '../api/usersApi'
import type { UserCreateInput, UserUpdateInput } from '../types/user'
import { userKeys } from './useUsers'

export interface UpdateUserVariables {
  id: number
  input: UserUpdateInput
}

export function useCreateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UserCreateInput) => createUserRequest(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: userKeys.all })
    },
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: UpdateUserVariables) => updateUserRequest(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: userKeys.all })
    },
  })
}
