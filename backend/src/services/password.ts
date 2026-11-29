import bcrypt from 'bcryptjs';
import { ApiError } from '../errors';

/** Custo igual ao formato dos hashes semeados ($2b$10$). */
const COST = 10;

export async function hashPassword(plain: string): Promise<string> {
  if (plain.length < 8) {
    throw new ApiError(400, 'WEAK_PASSWORD', 'Senha deve ter ao menos 8 caracteres');
  }
  return bcrypt.hash(plain, COST);
}

export async function comparePassword(plain: string, hash: string): Promise<boolean> {
  if (!plain || !hash) return false;
  return bcrypt.compare(plain, hash);
}
