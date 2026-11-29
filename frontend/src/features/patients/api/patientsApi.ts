import { apiClient } from '../../../shared/api/client'
import {
  patientCreateSchema,
  patientListSchema,
  patientSchema,
  patientUpdateSchema,
  type PatientCreateValues,
  type PatientUpdateValues,
} from '../schemas/patientSchema'
import type { Patient, PatientCreateInput, PatientUpdateInput } from '../types/patient'

function assertPatientId(id: number): void {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('ID de paciente inválido')
  }
}

function parsePatient(data: unknown): Patient {
  const parsed = patientSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('Resposta de paciente inválida', { cause: parsed.error })
  }
  return parsed.data
}

function parsePatientList(data: unknown): Patient[] {
  const parsed = patientListSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('Resposta de listagem de pacientes inválida', { cause: parsed.error })
  }
  return parsed.data
}

function buildCreateBody(data: PatientCreateValues): PatientCreateInput {
  const body: PatientCreateInput = {
    nome: data.nome,
    data_nascimento: data.data_nascimento,
  }

  if (data.email !== undefined) body.email = data.email
  if (data.telefone !== undefined) body.telefone = data.telefone
  if (data.contato_emergencia !== undefined) body.contato_emergencia = data.contato_emergencia
  if (data.observacoes_administrativas !== undefined) {
    body.observacoes_administrativas = data.observacoes_administrativas
  }

  return body
}

function buildUpdateBody(data: PatientUpdateValues): PatientUpdateInput {
  const body: PatientUpdateInput = {}

  if (data.nome !== undefined) body.nome = data.nome
  if (data.email !== undefined) body.email = data.email
  if (data.telefone !== undefined) body.telefone = data.telefone
  if (data.data_nascimento !== undefined) body.data_nascimento = data.data_nascimento
  if (data.contato_emergencia !== undefined) body.contato_emergencia = data.contato_emergencia
  if (data.observacoes_administrativas !== undefined) {
    body.observacoes_administrativas = data.observacoes_administrativas
  }
  if (data.situacao !== undefined) body.situacao = data.situacao

  return body
}

export async function listPatients(): Promise<Patient[]> {
  const { data } = await apiClient.get<unknown>('/patients')
  return parsePatientList(data)
}

export async function getPatient(id: number): Promise<Patient> {
  assertPatientId(id)

  const { data } = await apiClient.get<unknown>(`/patients/${id}`)
  return parsePatient(data)
}

export async function createPatient(input: PatientCreateInput): Promise<Patient> {
  const parsed = patientCreateSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error('Dados do paciente inválidos', { cause: parsed.error })
  }

  const { data } = await apiClient.post<unknown>('/patients', buildCreateBody(parsed.data))
  return parsePatient(data)
}

export async function updatePatient(id: number, input: PatientUpdateInput): Promise<Patient> {
  assertPatientId(id)

  const parsed = patientUpdateSchema.safeParse(input)
  if (!parsed.success) {
    throw new Error('Dados de atualização do paciente inválidos', { cause: parsed.error })
  }

  const { data } = await apiClient.patch<unknown>(`/patients/${id}`, buildUpdateBody(parsed.data))
  return parsePatient(data)
}
