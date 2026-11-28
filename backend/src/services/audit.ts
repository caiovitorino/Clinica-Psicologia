import type { AuditEntry, AuditFilters, AuditRepository, AuditRow } from '../types';

export interface AuditService {
  registrar(entry: AuditEntry): Promise<void>;
  listar(filters: AuditFilters): Promise<AuditRow[]>;
}

export function createAuditService(repo: AuditRepository): AuditService {
  return {
    registrar: (entry) => repo.insert({ ...entry, detalhes: entry.detalhes ?? {} }),
    listar: (filters) => repo.list(filters),
  };
}
