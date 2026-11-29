export const PATIENT_NAME_MIN_LENGTH = 2
export const PATIENT_NAME_MAX_LENGTH = 150
export const PATIENT_EMAIL_MAX_LENGTH = 150
export const PATIENT_PHONE_MAX_LENGTH = 20
export const PATIENT_CONTACT_MAX_LENGTH = 150

export const PATIENT_DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
export const PATIENT_DATE_ONLY_MESSAGE = 'Use AAAA-MM-DD'

export const PATIENT_NAME_MIN_MESSAGE = `Nome deve ter ao menos ${PATIENT_NAME_MIN_LENGTH} caracteres`
export const PATIENT_NAME_MAX_MESSAGE = `Nome deve ter no máximo ${PATIENT_NAME_MAX_LENGTH} caracteres`
export const PATIENT_EMAIL_INVALID_MESSAGE = 'Informe um e-mail válido'

export function patientMaxLengthMessage(max: number): string {
  return `Deve ter no máximo ${max} caracteres`
}
