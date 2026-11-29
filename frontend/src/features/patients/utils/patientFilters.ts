import type { Patient, PatientSituacao } from '../types/patient'

export type PatientSituationFilter = 'todos' | PatientSituacao

export const PATIENT_SITUATION_FILTERS: ReadonlyArray<{
  value: PatientSituationFilter
  label: string
}> = [
  { value: 'todos', label: 'Todos' },
  { value: 'ativo', label: 'Ativos' },
  { value: 'inativo', label: 'Inativos' },
]

function normalizeSearch(value: string): string {
  return value.trim().toLowerCase()
}

function searchableText(patient: Patient): string {
  return [patient.nome, patient.email, patient.telefone]
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .join(' ')
    .toLowerCase()
}

export function filterPatients(
  patients: readonly Patient[],
  search: string,
  situation: PatientSituationFilter
): Patient[] {
  const term = normalizeSearch(search)

  return patients.filter((patient) => {
    if (situation !== 'todos' && patient.situacao !== situation) return false
    if (!term) return true
    return searchableText(patient).includes(term)
  })
}
