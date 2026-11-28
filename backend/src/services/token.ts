import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import type { TokenService } from '../types';

export const tokenService: TokenService = {
  sign(payload) {
    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    });
  },

  verify(token) {
    return jwt.verify(token, env.JWT_SECRET) as unknown as ReturnType<TokenService['verify']>;
  },
};
