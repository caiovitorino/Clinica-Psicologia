import { auditFiltersSchema } from '../schemas/auditSchema'
import type { AuditFilters } from '../types/audit'

/**
 * Usa o schema aprovado na B2 para que filtros equivalentes compartilhem a
 * mesma entrada de cache. Entradas inválidas são mantidas como recebidas: a
 * validação definitiva continua sendo da camada de API.
 */
function normalizeFilters(filters?: AuditFilters): AuditFilters {
  const result = auditFiltersSchema.safeParse(filters ?? {})
  return result.success ? result.data : (filters ?? {})
}

export const auditKeys = {
  all: ['audit'] as const,
  list: (filters?: AuditFilters) => ['audit', 'list', normalizeFilters(filters)] as const,
}
