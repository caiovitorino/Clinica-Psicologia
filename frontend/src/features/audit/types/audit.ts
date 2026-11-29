/** Valor JSON seguro devolvido pelo backend em `detalhes`. */
export type AuditJsonValue =
  | string
  | number
  | boolean
  | null
  | AuditJsonValue[]
  | { [key: string]: AuditJsonValue }

/** Registro real de `GET /audit-logs`, respeitando a nulabilidade do contrato. */
export interface AuditLog {
  id: number
  usuario_id: number | null
  acao: string
  entidade: string | null
  entidade_id: number | null
  detalhes: Record<string, AuditJsonValue>
  ip_origem: string | null
  criado_em: string
}

/** Filtros aceitos por `GET /audit-logs`. Todos são opcionais. */
export interface AuditFilters {
  usuario_id?: number
  acao?: string
  entidade?: string
  de?: string
  ate?: string
  limit?: number
  offset?: number
}
