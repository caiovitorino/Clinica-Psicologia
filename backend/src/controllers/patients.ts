import { asyncHandler } from '../errors';
import type { PatientService } from '../services/patients';
import type { PatientCreateInput, PatientUpdateFields } from '../types';
import { ipFrom, requireAuth } from '../utils';

export function createPatientsController(service: PatientService) {
  return {
    list: asyncHandler(async (req, res) => {
      res.json(await service.list(requireAuth(req)));
    }),

    getById: asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      res.json(await service.findById(id, requireAuth(req)));
    }),

    create: asyncHandler(async (req, res) => {
      const body = req.body as PatientCreateInput;
      const created = await service.create(body, requireAuth(req), ipFrom(req));
      res.status(201).json(created);
    }),

    update: asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const fields = req.body as PatientUpdateFields;
      const updated = await service.update(id, fields, requireAuth(req), ipFrom(req));
      res.json(updated);
    }),
  };
}
