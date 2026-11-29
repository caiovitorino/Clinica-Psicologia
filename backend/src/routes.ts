import { Router } from 'express';
import { PERMISSIONS } from './config/permissions';
import { createAuditController } from './controllers/audit';
import { createAuthController } from './controllers/auth';
import { createPatientsController } from './controllers/patients';
import { createProfilesController } from './controllers/profiles';
import { createPsychologistsController } from './controllers/psychologists';
import { createUsersController } from './controllers/users';
import { authenticate, authorize, validate } from './middlewares';
import type { AuditService } from './services/audit';
import type { AuthService } from './services/auth';
import type { PatientService } from './services/patients';
import type { ProfileService } from './services/profiles';
import type { PsychologistService } from './services/psychologists';
import type { UserService } from './services/users';
import type { TokenService } from './types';
import {
  auditQuerySchema,
  createPatientSchema,
  createPsychologistSchema,
  createUserSchema,
  getPatientSchema,
  loginSchema,
  updatePatientSchema,
  updateUserSchema,
} from './validation';

export function createRoutes(deps: {
  tokens: TokenService;
  auth: AuthService;
  users: UserService;
  profiles: ProfileService;
  psychologists: PsychologistService;
  patients: PatientService;
  audit: AuditService;
}): Router {
  const router = Router();
  const authController = createAuthController(deps.auth);
  const usersController = createUsersController(deps.users);
  const profilesController = createProfilesController(deps.profiles);
  const psychologistsController = createPsychologistsController(deps.psychologists);
  const patientsController = createPatientsController(deps.patients);
  const auditController = createAuditController(deps.audit);
  const authenticateRequest = authenticate(deps.tokens);

  router.post('/auth/login', validate(loginSchema), authController.login);
  router.post('/auth/logout', authenticateRequest, authController.logout);

  router.get('/users', authenticateRequest, authorize(PERMISSIONS.USER_READ), usersController.list);
  router.post(
    '/users',
    authenticateRequest,
    authorize(PERMISSIONS.USER_WRITE),
    validate(createUserSchema),
    usersController.create
  );
  router.patch(
    '/users/:id',
    authenticateRequest,
    authorize(PERMISSIONS.USER_WRITE),
    validate(updateUserSchema),
    usersController.update
  );

  router.get(
    '/profiles',
    authenticateRequest,
    authorize(PERMISSIONS.USER_WRITE),
    profilesController.list
  );

  router.get(
    '/psychologists',
    authenticateRequest,
    authorize(PERMISSIONS.PSYCHOLOGIST_READ),
    psychologistsController.list
  );
  router.post(
    '/psychologists',
    authenticateRequest,
    authorize(PERMISSIONS.PSYCHOLOGIST_WRITE),
    validate(createPsychologistSchema),
    psychologistsController.create
  );

  router.get(
    '/patients',
    authenticateRequest,
    authorize(PERMISSIONS.PATIENT_READ),
    patientsController.list
  );
  router.post(
    '/patients',
    authenticateRequest,
    authorize(PERMISSIONS.PATIENT_WRITE),
    validate(createPatientSchema),
    patientsController.create
  );
  router.get(
    '/patients/:id',
    authenticateRequest,
    authorize(PERMISSIONS.PATIENT_READ),
    validate(getPatientSchema),
    patientsController.getById
  );
  router.patch(
    '/patients/:id',
    authenticateRequest,
    authorize(PERMISSIONS.PATIENT_WRITE),
    validate(updatePatientSchema),
    patientsController.update
  );

  router.get(
    '/audit-logs',
    authenticateRequest,
    authorize(PERMISSIONS.AUDIT_READ),
    validate(auditQuerySchema),
    auditController.list
  );

  return router;
}
