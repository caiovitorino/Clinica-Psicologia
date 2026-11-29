import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Recurso não encontrado' } });
}

type MySqlError = { code?: string };

function fromMySql(error: MySqlError): ApiError | null {
  switch (error.code) {
    case 'ER_DUP_ENTRY':
      return new ApiError(409, 'CONFLICT', 'Registro já existe com esse valor único');
    case 'ER_NO_REFERENCED_ROW_2':
    case 'ER_NO_REFERENCED_ROW':
      return new ApiError(422, 'INVALID_REFERENCE', 'Referência inválida');
    case 'ER_ROW_IS_REFERENCED_2':
    case 'ER_ROW_IS_REFERENCED':
      return new ApiError(409, 'REFERENCED', 'Registro possui dependências e não pode ser alterado');
    case 'ER_CHECK_CONSTRAINT_VIOLATED':
    case 'ER_TRUNCATED_WRONG_VALUE':
      return new ApiError(422, 'INVALID_DATA', 'Dados violam uma restrição do banco');
    case 'ER_SIGNAL_EXCEPTION':
      return new ApiError(409, 'AUDIT_IMMUTABLE', 'Registro de auditoria é somente leitura');
    default:
      return null;
  }
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof ApiError) {
    res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Dados inválidos', details: error.flatten() },
    });
    return;
  }

  const name = (error as { name?: string })?.name;
  if (name === 'TokenExpiredError') {
    res.status(401).json({ error: { code: 'TOKEN_EXPIRED', message: 'Token expirado' } });
    return;
  }
  if (name === 'JsonWebTokenError' || name === 'NotBeforeError') {
    res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Token inválido' } });
    return;
  }

  const mapped = fromMySql(error as MySqlError);
  if (mapped) {
    res.status(mapped.status).json({ error: { code: mapped.code, message: mapped.message } });
    return;
  }

  console.error('[erro não tratado]', error);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor' } });
}
