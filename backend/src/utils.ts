import type { Request } from 'express';
import { ApiError } from './errors';
import type { SafeUser, TokenPayload, UserWithHash } from './types';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function ipFrom(req: Request): string | null {
  const ip = req.ip || req.socket.remoteAddress || null;
  return ip ? ip.slice(0, 45) : null;
}

export function requireAuth(req: Request): TokenPayload {
  if (!req.auth) throw new ApiError(401, 'UNAUTHORIZED', 'Autenticação necessária');
  return req.auth;
}

export function toSafeUser(user: SafeUser | UserWithHash): SafeUser {
  const { senha_hash: _senhaHash, ...safe } = user as UserWithHash;
  return safe;
}
