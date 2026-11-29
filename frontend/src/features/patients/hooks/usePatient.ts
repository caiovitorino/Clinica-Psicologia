import { useQuery } from '@tanstack/react-query'
import { getPatient } from '../api/patientsApi'
import { patientKeys } from './usePatients'

export function usePatient(id: number | null | undefined) {
  const patientId = typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : null

  return useQuery({
    queryKey: patientKeys.detail(patientId ?? 0),
    queryFn: () => {
      if (patientId === null) throw new Error('ID de paciente inválido')
      return getPatient(patientId)
    },
    enabled: patientId !== null,
  })
}
