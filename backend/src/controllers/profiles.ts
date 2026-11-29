import { asyncHandler } from '../errors';
import type { ProfileService } from '../services/profiles';

export function createProfilesController(service: ProfileService) {
  return {
    list: asyncHandler(async (_req, res) => {
      res.json(await service.list());
    }),
  };
}
