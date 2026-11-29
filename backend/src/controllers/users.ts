import { asyncHandler } from '../errors';
import type { UserService } from '../services/users';
import type { UserUpdateFields } from '../types';
import { ipFrom, requireAuth } from '../utils';

export function createUsersController(service: UserService) {
  return {
    list: asyncHandler(async (_req, res) => {
      res.json(await service.list());
    }),

    create: asyncHandler(async (req, res) => {
      const body = req.body as { nome: string; email: string; perfil_id: number; senha: string };
      const created = await service.create(body, requireAuth(req), ipFrom(req));
      res.status(201).json(created);
    }),

    update: asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const fields = req.body as UserUpdateFields;
      const updated = await service.update(id, fields, requireAuth(req), ipFrom(req));
      res.json(updated);
    }),
  };
}
