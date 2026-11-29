import { apiClient } from '../../../shared/api/client'
import { auditFiltersSchema, auditListSchema } from '../schemas/auditSchema'
import type { AuditFilters, AuditLog } from '../types/audit'

function parseAuditLogList(data: unknown): AuditLog[] {
  const parsed = auditListSchema.safeParse(data)
  if (!parsed.success) {
    throw new Error('Resposta de listagem de auditoria inválida', { cause: parsed.error })
  }
  return parsed.data
}

function buildParams(filters: AuditFilters): Record<string, string | number> | undefined {
  const params: Record<string, string | number> = {}

  if (filters.usuario_id !== undefined) params.usuario_id = filters.usuario_id
  if (filters.acao !== undefined) params.acao = filters.acao
  if (filters.entidade !== undefined) params.entidade = filters.entidade
  if (filters.de !== undefined) params.de = filters.de
  if (filters.ate !== undefined) params.ate = filters.ate
  if (filters.limit !== undefined) params.limit = filters.limit
  if (filters.offset !== undefined) params.offset = filters.offset

  return Object.keys(params).length > 0 ? params : undefined
}

export async function listAuditLogs(filters?: AuditFilters): Promise<AuditLog[]> {
  const parsedFilters = auditFiltersSchema.safeParse(filters ?? {})
  if (!parsedFilters.success) {
    throw new Error('Filtros de auditoria inválidos', { cause: parsedFilters.error })
  }

  const params = buildParams(parsedFilters.data)
  const { data } = await apiClient.get<unknown>('/audit-logs', { params })

  return parseAuditLogList(data)
}
