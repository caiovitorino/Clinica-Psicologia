import { useQuery } from '@tanstack/react-query'
import { listPatients } from '../api/patientsApi'

export const patientKeys = {
  all: ['patients'] as const,
  list: () => ['patients', 'list'] as const,
  detail: (id: number) => ['patients', 'detail', id] as const,
}

export function usePatients() {
  return useQuery({
    queryKey: patientKeys.list(),
    queryFn: listPatients,
  })
}
