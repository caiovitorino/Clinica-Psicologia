import type { AuditEntry, AuditFilters, AuditRepository, AuditRow, DbExecutor } from '../types';

export interface AuditService {
  registrar(entry: AuditEntry, executor?: DbExecutor): Promise<void>;
  listar(filters: AuditFilters): Promise<AuditRow[]>;
}

export function createAuditService(repo: AuditRepository): AuditService {
  return {
    registrar: (entry, executor) =>
      repo.insert({ ...entry, detalhes: entry.detalhes ?? {} }, executor),
    listar: (filters) => repo.list(filters),
  };
}
