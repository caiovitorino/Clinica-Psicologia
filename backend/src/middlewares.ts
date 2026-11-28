import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { ApiError } from './errors';
import type { Perfil, TokenService } from './types';

export function authenticate(tokens: TokenService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.header('authorization');
    if (!header || !header.startsWith('Bearer ')) {
      next(new ApiError(401, 'UNAUTHORIZED', 'Token Bearer ausente'));
      return;
    }
    try {
      req.auth = tokens.verify(header.slice('Bearer '.length).trim());
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function authorize(perfis: Perfil[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      next(new ApiError(401, 'UNAUTHORIZED', 'Autenticação necessária'));
      return;
    }
    if (!perfis.includes(req.auth.perfil)) {
      next(new ApiError(403, 'FORBIDDEN', 'Perfil não autorizado'));
      return;
    }
    next();
  };
}

export function validate(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse({ body: req.body, query: req.query, params: req.params });
    if (!result.success) {
      next(result.error);
      return;
    }
    const parsed = result.data as { body?: unknown; query?: unknown; params?: unknown };
    if (parsed.body !== undefined) req.body = parsed.body;
    if (parsed.query !== undefined) req.query = parsed.query as Request['query'];
    if (parsed.params !== undefined) req.params = parsed.params as Request['params'];
    next();
  };
}
