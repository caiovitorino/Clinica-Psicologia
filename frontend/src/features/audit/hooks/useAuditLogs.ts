import { useQuery } from '@tanstack/react-query'
import { listAuditLogs } from '../api/auditApi'
import type { AuditFilters } from '../types/audit'
import { auditKeys } from './auditKeys'

export function useAuditLogs(filters?: AuditFilters) {
  return useQuery({
    queryKey: auditKeys.list(filters),
    queryFn: () => listAuditLogs(filters),
  })
}
