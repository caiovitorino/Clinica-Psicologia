import type { Perfil } from '../types';

/**
 * Decisão explícita de autorização — o enunciado não definia todas as permissões.
 * Baseado nas descrições semeadas em database/seed.sql:
 * - administrador: gerencia usuários e consulta logs;
 * - atendente: consultas administrativas autorizadas;
 * - psicólogo: painel próprio e pacientes vinculados;
 * - pacientes: leitura e escrita para os três perfis, com isolamento por vínculo ativo.
 *
 * Se o grupo decidir que atendente também cria/edita usuários, basta incluir
 * 'atendente' em USER_WRITE. Nenhuma regra está sendo inventada silenciosamente.
 */
export const PERMISSIONS = {
  USER_READ: ['administrador', 'atendente'] as Perfil[],
  USER_WRITE: ['administrador'] as Perfil[],
  PSYCHOLOGIST_READ: ['administrador', 'atendente'] as Perfil[],
  PSYCHOLOGIST_WRITE: ['administrador'] as Perfil[],
  PATIENT_READ: ['administrador', 'atendente', 'psicologo'] as Perfil[],
  PATIENT_WRITE: ['administrador', 'atendente', 'psicologo'] as Perfil[],
  AUDIT_READ: ['administrador'] as Perfil[],
} as const;
