export const PATIENT_INVALID_ID_MESSAGE = 'Paciente inválido.'

export function parsePatientId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null

  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
