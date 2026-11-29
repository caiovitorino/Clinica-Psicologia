import type { Perfil } from '../types';

/**
 * Decisão explícita de autorização — o enunciado não definia todas as permissões.
 * Baseado nas descrições semeadas em database/seed.sql:
 * - administrador: gerencia usuários e consulta logs;
 * - atendente: consultas administrativas autorizadas;
 * - psicólogo: painel próprio e pacientes vinculados (fora do escopo desta entrega).
 *
 * Se o grupo decidir que atendente também cria/edita usuários, basta incluir
 * 'atendente' em USER_WRITE. Nenhuma regra está sendo inventada silenciosamente.
 */
export const PERMISSIONS = {
  USER_READ: ['administrador', 'atendente'] as Perfil[],
  USER_WRITE: ['administrador'] as Perfil[],
  AUDIT_READ: ['administrador'] as Perfil[],
} as const;
