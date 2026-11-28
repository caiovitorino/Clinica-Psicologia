import { asyncHandler } from '../errors';
import type { AuditService } from '../services/audit';
import type { AuditFilters } from '../types';

export function createAuditController(service: AuditService) {
  return {
    list: asyncHandler(async (req, res) => {
      const filters = req.query as unknown as AuditFilters;
      res.json(await service.listar(filters));
    }),
  };
}
