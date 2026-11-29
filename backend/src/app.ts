import express, { type Express } from 'express';
import { errorHandler, notFound } from './errors';
import { createRoutes } from './routes';
import { createAuditService } from './services/audit';
import { createAuthService } from './services/auth';
import { createPatientService } from './services/patients';
import { createProfileService } from './services/profiles';
import { createPsychologistService } from './services/psychologists';
import { createUserService } from './services/users';
import type { AppDependencies } from './types';

export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.use(express.json({ limit: '100kb' }));

  const audit = createAuditService(deps.audit);
  const auth = createAuthService({ users: deps.users, audit, tokens: deps.tokens });
  const users = createUserService({ users: deps.users, audit });
  const profiles = createProfileService({ profiles: deps.profiles });
  const psychologists = createPsychologistService({
    users: deps.users,
    psychologists: deps.psychologists,
    audit,
  });
  const patients = createPatientService({
    patients: deps.patients,
    psychologists: deps.psychologists,
    audit,
  });

  app.use('/api', createRoutes({ tokens: deps.tokens, auth, users, profiles, psychologists, patients, audit }));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
