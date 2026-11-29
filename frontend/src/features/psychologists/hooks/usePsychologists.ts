import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createPsychologist as createPsychologistRequest,
  listPsychologists,
} from '../api/psychologistsApi'
import type { PsychologistCreateInput } from '../types/psychologist'
import { psychologistKeys } from './psychologistsKeys'

export function usePsychologists() {
  return useQuery({
    queryKey: psychologistKeys.list(),
    queryFn: () => listPsychologists(),
  })
}

export function useCreatePsychologist() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: PsychologistCreateInput) => createPsychologistRequest(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: psychologistKeys.all })
    },
  })
}
