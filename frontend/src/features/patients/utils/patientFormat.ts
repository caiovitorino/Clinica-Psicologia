import type { Patient, PatientUpdateInput } from '../types/patient'

export function normalizeNullableText(value: string | null | undefined): string | null | undefined {
  if (value === undefined || value === null) return value

  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

export function normalizeRequiredText(value: string | undefined): string | undefined {
  return value === undefined ? undefined : value.trim()
}

export function toDateInputValue(value: string): string {
  return value.slice(0, 10)
}

export function formatPatientDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(toDateInputValue(value))
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value
}

export function formatPatientDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  const hours = String(date.getUTCHours()).padStart(2, '0')
  const minutes = String(date.getUTCMinutes()).padStart(2, '0')

  return `${day}/${month}/${year} ${hours}:${minutes}`
}

export function changedPatientFields(original: Patient, input: PatientUpdateInput): PatientUpdateInput {
  const changes: PatientUpdateInput = {}

  const nome = normalizeRequiredText(input.nome)
  if (nome !== undefined && nome !== original.nome) {
    changes.nome = nome
  }

  const email = normalizeNullableText(input.email)
  if (email !== undefined && email !== original.email) {
    changes.email = email
  }

  const telefone = normalizeNullableText(input.telefone)
  if (telefone !== undefined && telefone !== original.telefone) {
    changes.telefone = telefone
  }

  const dataNascimento = input.data_nascimento
  if (
    dataNascimento !== undefined &&
    dataNascimento !== toDateInputValue(original.data_nascimento)
  ) {
    changes.data_nascimento = dataNascimento
  }

  const contatoEmergencia = normalizeNullableText(input.contato_emergencia)
  if (contatoEmergencia !== undefined && contatoEmergencia !== original.contato_emergencia) {
    changes.contato_emergencia = contatoEmergencia
  }

  const observacoes = normalizeNullableText(input.observacoes_administrativas)
  if (observacoes !== undefined && observacoes !== original.observacoes_administrativas) {
    changes.observacoes_administrativas = observacoes
  }

  const situacao = input.situacao
  if (situacao !== undefined && situacao !== original.situacao) {
    changes.situacao = situacao
  }

  return changes
}
