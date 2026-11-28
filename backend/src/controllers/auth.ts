import { asyncHandler } from '../errors';
import type { AuthService } from '../services/auth';
import { ipFrom, requireAuth } from '../utils';

export function createAuthController(service: AuthService) {
  return {
    login: asyncHandler(async (req, res) => {
      const { email, senha } = req.body as { email: string; senha: string };
      res.json(await service.login(email, senha, ipFrom(req)));
    }),

    logout: asyncHandler(async (req, res) => {
      await service.logout(requireAuth(req), ipFrom(req));
      res.status(204).end();
    }),
  };
}
