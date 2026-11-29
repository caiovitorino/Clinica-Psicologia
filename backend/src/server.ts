import { createApp } from './app';
import { closePool, testarConexao } from './config/database';
import { env } from './config/env';
import { auditRepository } from './repositories/audit';
import { patientRepository } from './repositories/patients';
import { profileRepository } from './repositories/profiles';
import { psychologistRepository } from './repositories/psychologists';
import { userRepository } from './repositories/users';
import { tokenService } from './services/token';

async function main(): Promise<void> {
  await testarConexao();

  const app = createApp({
    users: userRepository,
    audit: auditRepository,
    psychologists: psychologistRepository,
    patients: patientRepository,
    tokens: tokenService,
    profiles: profileRepository,
  });

  const server = app.listen(env.PORT, () => {
    console.log(`[api] ouvindo na porta ${env.PORT}`);
  });

  const shutdown = (): void => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('[startup] falha ao iniciar:', error);
  process.exit(1);
});
