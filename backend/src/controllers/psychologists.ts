import { asyncHandler } from '../errors';
import type { PsychologistService } from '../services/psychologists';
import type { PsychologistCreateInput } from '../types';
import { ipFrom, requireAuth } from '../utils';

export function createPsychologistsController(service: PsychologistService) {
  return {
    list: asyncHandler(async (_req, res) => {
      res.json(await service.list());
    }),

    create: asyncHandler(async (req, res) => {
      const body = req.body as PsychologistCreateInput;
      const created = await service.create(body, requireAuth(req), ipFrom(req));
      res.status(201).json(created);
    }),
  };
}
