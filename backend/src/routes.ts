import { Router } from 'express';
import { PERMISSIONS } from './config/permissions';
import { createAuditController } from './controllers/audit';
import { createAuthController } from './controllers/auth';
import { createUsersController } from './controllers/users';
import { authenticate, authorize, validate } from './middlewares';
import type { AuditService } from './services/audit';
import type { AuthService } from './services/auth';
import type { UserService } from './services/users';
import type { TokenService } from './types';
import { auditQuerySchema, createUserSchema, loginSchema, updateUserSchema } from './validation';

export function createRoutes(deps: {
  tokens: TokenService;
  auth: AuthService;
  users: UserService;
  audit: AuditService;
}): Router {
  const router = Router();
  const authController = createAuthController(deps.auth);
  const usersController = createUsersController(deps.users);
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
    '/audit-logs',
    authenticateRequest,
    authorize(PERMISSIONS.AUDIT_READ),
    validate(auditQuerySchema),
    auditController.list
  );

  return router;
}
