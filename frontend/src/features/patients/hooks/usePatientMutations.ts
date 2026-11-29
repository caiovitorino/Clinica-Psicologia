import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createPatient as createPatientRequest,
  updatePatient as updatePatientRequest,
} from '../api/patientsApi'
import type {
  Patient,
  PatientCreateInput,
  PatientSituacao,
  PatientUpdateInput,
} from '../types/patient'
import { changedPatientFields } from '../utils/patientFormat'
import { patientKeys } from './usePatients'

export interface UpdatePatientVariables {
  id: number
  original: Patient
  input: PatientUpdateInput
}

export interface UpdatePatientSituationVariables {
  id: number
  situacao: PatientSituacao
}

export function useCreatePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: PatientCreateInput) => createPatientRequest(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.all })
    },
  })
}

export function useUpdatePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, original, input }: UpdatePatientVariables) => {
      const changes = changedPatientFields(original, input)
      return Object.keys(changes).length === 0 ? Promise.resolve(original) : updatePatientRequest(id, changes)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.all })
    },
  })
}

export function useUpdatePatientSituation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, situacao }: UpdatePatientSituationVariables) =>
      updatePatientRequest(id, { situacao }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: patientKeys.all })
    },
  })
}

export function usePatientMutations() {
  return {
    create: useCreatePatient(),
    update: useUpdatePatient(),
  }
}
