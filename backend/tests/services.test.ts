import assert from 'node:assert/strict';
import test from 'node:test';
import type { AuditEntry, AuditFilters, AuditRepository, AuditRow, TokenService, UserRepository, UserWithHash } from '../src/types';
import { createAuditService } from '../src/services/audit';
import { createAuthService } from '../src/services/auth';
import { hashPassword } from '../src/services/password';
import { createUserService } from '../src/services/users';

function baseUser(overrides: Partial<UserWithHash> = {}): UserWithHash {
  return {
    id: 1,
    nome: 'Admin',
    email: 'admin@teste.local',
    perfil_id: 1,
    perfil: 'administrador',
    situacao: 'ativo',
    ultimo_login: null,
    criado_em: new Date(),
    atualizado_em: new Date(),
    senha_hash: '',
    ...overrides,
  };
}

async function makeDeps(overrides: Partial<UserWithHash> = {}) {
  const senha_hash = await hashPassword('SenhaDeTeste@123');
  const users: UserWithHash[] = [baseUser({ senha_hash, ...overrides })];
  const auditEntries: AuditEntry[] = [];

  const userRepo: UserRepository = {
    async findByEmail(email) {
      return users.find((user) => user.email === email) ?? null;
    },
    async findById(id) {
      return users.find((user) => user.id === id) ?? null;
    },
    async list() {
      return users.map(({ senha_hash: _hash, ...user }) => user);
    },
    async create(input) {
      const id = users.length + 1;
      users.push(baseUser({ id, ...input }));
      return id;
    },
    async update(id, fields) {
      const user = users.find((item) => item.id === id);
      if (!user) return 0;
      Object.assign(user, fields);
      return 1;
    },
    async updateUltimoLogin(id) {
      const user = users.find((item) => item.id === id);
      if (user) user.ultimo_login = new Date();
    },
  };

  const auditRepo: AuditRepository = {
    async insert(entry) {
      auditEntries.push(entry);
    },
    async list(_filters: AuditFilters) {
      return auditEntries.map((entry, index) => ({
        ...entry,
        id: index + 1,
        detalhes: entry.detalhes ?? {},
        criado_em: new Date(),
      })) as AuditRow[];
    },
  };

  const tokens: TokenService = {
    sign: () => 'token-de-teste',
    verify: () => ({ sub: 1, perfil_id: 1, perfil: 'administrador' }),
  };

  return { users, userRepo, auditRepo, auditEntries, tokens, audit: createAuditService(auditRepo) };
}

const actor = { sub: 1, perfil_id: 1, perfil: 'administrador' as const };

test('login válido gera token, atualiza ultimo_login e registra LOGIN', async () => {
  const deps = await makeDeps();
  const service = createAuthService({ users: deps.userRepo, audit: deps.audit, tokens: deps.tokens });

  const result = await service.login('  ADMIN@teste.local  ', 'SenhaDeTeste@123', '127.0.0.1');

  assert.equal(result.token, 'token-de-teste');
  assert.equal('senha_hash' in result.usuario, false);
  assert.ok(deps.users[0].ultimo_login instanceof Date);
  assert.deepEqual(
    deps.auditEntries.map((entry) => entry.acao),
    ['LOGIN']
  );
  assert.equal(deps.auditEntries[0].usuario_id, 1);
});

test('senha incorreta registra LOGIN_FALHOU com o usuário identificado', async () => {
  const deps = await makeDeps();
  const service = createAuthService({ users: deps.userRepo, audit: deps.audit, tokens: deps.tokens });

  await assert.rejects(
    () => service.login('admin@teste.local', 'senha-errada', '127.0.0.1'),
    (error) => (error as { status: number }).status === 401
  );
  assert.equal(deps.auditEntries[0].acao, 'LOGIN_FALHOU');
  assert.equal(deps.auditEntries[0].usuario_id, 1);
});

test('e-mail inexistente registra LOGIN_FALHOU sem usuario_id', async () => {
  const deps = await makeDeps();
  const service = createAuthService({ users: deps.userRepo, audit: deps.audit, tokens: deps.tokens });

  await assert.rejects(
    () => service.login('inexistente@teste.local', 'SenhaDeTeste@123', '127.0.0.1'),
    (error) => (error as { status: number }).status === 401
  );
  assert.equal(deps.auditEntries[0].acao, 'LOGIN_FALHOU');
  assert.equal(deps.auditEntries[0].usuario_id, null);
});

test('usuário bloqueado não recebe token e gera LOGIN_FALHOU', async () => {
  const deps = await makeDeps({ situacao: 'bloqueado' });
  const service = createAuthService({ users: deps.userRepo, audit: deps.audit, tokens: deps.tokens });

  await assert.rejects(
    () => service.login('admin@teste.local', 'SenhaDeTeste@123', '127.0.0.1'),
    (error) => (error as { status: number }).status === 403
  );
  assert.equal(deps.auditEntries[0].detalhes?.motivo, 'situacao_bloqueado');
});

test('logout registra LOGOUT', async () => {
  const deps = await makeDeps();
  const service = createAuthService({ users: deps.userRepo, audit: deps.audit, tokens: deps.tokens });

  await service.logout(actor, '127.0.0.1');

  assert.equal(deps.auditEntries[0].acao, 'LOGOUT');
  assert.equal(deps.auditEntries[0].usuario_id, 1);
});

test('criação de usuário salva hash bcrypt e registra CRIAR_USUARIO', async () => {
  const deps = await makeDeps();
  const service = createUserService({ users: deps.userRepo, audit: deps.audit });

  const created = await service.create(
    { nome: 'Novo', email: 'NOVO@teste.local', perfil_id: 3, senha: 'SenhaDeTeste@123' },
    actor,
    '127.0.0.1'
  );

  assert.equal('senha_hash' in created, false);
  assert.equal(deps.users[1].email, 'novo@teste.local');
  assert.match(deps.users[1].senha_hash, /^\$2[aby]\$/);
  assert.equal(deps.auditEntries[0].acao, 'CRIAR_USUARIO');
  assert.equal(JSON.stringify(deps.auditEntries[0]).includes('senha_hash'), false);
});

test('atualização registra ATUALIZAR_USUARIO sem expor senha', async () => {
  const deps = await makeDeps();
  const service = createUserService({ users: deps.userRepo, audit: deps.audit });

  const updated = await service.update(1, { situacao: 'bloqueado' }, actor, '127.0.0.1');

  assert.equal(updated.situacao, 'bloqueado');
  const log = deps.auditEntries[0];
  assert.equal(log.acao, 'ATUALIZAR_USUARIO');
  assert.deepEqual(log.detalhes?.campos, ['situacao']);
  assert.equal(JSON.stringify(log).includes('senha_hash'), false);
});
