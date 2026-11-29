import type { Patient } from '../../patients/types/patient'
import type { Psychologist } from '../../psychologists/types/psychologist'
import type { User } from '../../users/types/user'
import type {
  AdminDashboardMetrics,
  PatientMetrics,
  PsychologistMetrics,
  PsychologistPatientMetrics,
  UserMetrics,
} from '../types/dashboard'

/**
 * O backend normaliza campos textuais opcionais vazios para `null`. Esta
 * verificação apenas evita contar uma string vazia como informação presente;
 * não cria nenhum conceito novo de contato.
 */
function hasValue(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0
}

export function calculateUserMetrics(users: readonly User[]): UserMetrics {
  const metrics: UserMetrics = {
    total: 0,
    ativos: 0,
    inativos: 0,
    bloqueados: 0,
    administradores: 0,
    psicologos: 0,
    atendentes: 0,
    semUltimoLogin: 0,
  }

  for (const user of users) {
    metrics.total += 1

    if (user.situacao === 'ativo') metrics.ativos += 1
    else if (user.situacao === 'inativo') metrics.inativos += 1
    else if (user.situacao === 'bloqueado') metrics.bloqueados += 1

    if (user.perfil === 'administrador') metrics.administradores += 1
    else if (user.perfil === 'psicologo') metrics.psicologos += 1
    else if (user.perfil === 'atendente') metrics.atendentes += 1

    if (user.ultimo_login === null) metrics.semUltimoLogin += 1
  }

  return metrics
}

export function calculatePsychologistMetrics(
  psychologists: readonly Psychologist[],
): PsychologistMetrics {
  const metrics: PsychologistMetrics = {
    total: 0,
    contasAtivas: 0,
    contasInativas: 0,
    contasBloqueadas: 0,
  }

  for (const psychologist of psychologists) {
    metrics.total += 1

    const situacao = psychologist.usuario.situacao
    if (situacao === 'ativo') metrics.contasAtivas += 1
    else if (situacao === 'inativo') metrics.contasInativas += 1
    else if (situacao === 'bloqueado') metrics.contasBloqueadas += 1
  }

  return metrics
}

export function calculatePatientMetrics(patients: readonly Patient[]): PatientMetrics {
  const metrics: PatientMetrics = {
    total: 0,
    ativos: 0,
    inativos: 0,
  }

  for (const patient of patients) {
    metrics.total += 1

    if (patient.situacao === 'ativo') metrics.ativos += 1
    else if (patient.situacao === 'inativo') metrics.inativos += 1
  }

  return metrics
}

export function calculatePsychologistPatientMetrics(
  patients: readonly Patient[],
): PsychologistPatientMetrics {
  const basicMetrics = calculatePatientMetrics(patients)
  let comTelefone = 0
  let comEmail = 0

  for (const patient of patients) {
    if (hasValue(patient.telefone)) comTelefone += 1
    if (hasValue(patient.email)) comEmail += 1
  }

  return {
    ...basicMetrics,
    comTelefone,
    comEmail,
  }
}

export function calculateAdminDashboardMetrics(
  users: readonly User[],
  psychologists: readonly Psychologist[],
  patients: readonly Patient[],
): AdminDashboardMetrics {
  return {
    usuarios: calculateUserMetrics(users),
    psicologos: calculatePsychologistMetrics(psychologists),
    pacientes: calculatePatientMetrics(patients),
  }
}
