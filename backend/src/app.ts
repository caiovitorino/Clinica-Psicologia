import express, { type Express } from 'express';
import { errorHandler, notFound } from './errors';
import { createRoutes } from './routes';
import { createAuditService } from './services/audit';
import { createAuthService } from './services/auth';
import { createUserService } from './services/users';
import type { AppDependencies } from './types';

export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.use(express.json({ limit: '100kb' }));

  const audit = createAuditService(deps.audit);
  const auth = createAuthService({ users: deps.users, audit, tokens: deps.tokens });
  const users = createUserService({ users: deps.users, audit });

  app.use('/api', createRoutes({ tokens: deps.tokens, auth, users, audit }));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
