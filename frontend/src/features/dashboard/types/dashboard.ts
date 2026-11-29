export interface UserMetrics {
  total: number
  ativos: number
  inativos: number
  bloqueados: number
  administradores: number
  psicologos: number
  atendentes: number
  semUltimoLogin: number
}

export interface PsychologistMetrics {
  total: number
  contasAtivas: number
  contasInativas: number
  contasBloqueadas: number
}

export interface PatientMetrics {
  total: number
  ativos: number
  inativos: number
}

export interface PsychologistPatientMetrics extends PatientMetrics {
  comTelefone: number
  comEmail: number
}

export interface AdminDashboardMetrics {
  usuarios: UserMetrics
  psicologos: PsychologistMetrics
  pacientes: PatientMetrics
}
