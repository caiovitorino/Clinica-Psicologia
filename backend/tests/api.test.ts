import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app';
import { hashPassword } from '../src/services/password';
import type {
  AuditEntry,
  AuditFilters,
  AuditRepository,
  AuditRow,
  DbTransaction,
  PatientRepository,
  PsychologistRepository,
  PsychologistView,
  TokenPayload,
  TokenService,
  UserRepository,
  UserWithHash,
} from '../src/types';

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

function invalidToken(): Error {
  const error = new Error('Token inválido');
  error.name = 'JsonWebTokenError';
  return error;
}

async function makeApi() {
  const senha_hash = await hashPassword('SenhaDeTeste@123');
  const users: UserWithHash[] = [baseUser({ senha_hash })];
  const logs: AuditEntry[] = [];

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
      logs.push(entry);
    },
    async list(_filters: AuditFilters) {
      return logs.map((entry, index) => ({
        ...entry,
        id: index + 1,
        detalhes: entry.detalhes ?? {},
        criado_em: new Date(),
      })) as AuditRow[];
    },
  };

  const psychologistRepo: PsychologistRepository = {
    async list() {
      return [] as PsychologistView[];
    },
    async findById() {
      return null;
    },
    async findByUsuarioId() {
      return null;
    },
    async findByCrp() {
      return null;
    },
    async create() {
      return 1;
    },
  };

  const patientRepo: PatientRepository = {
    async list() {
      return [];
    },
    async findById() {
      return null;
    },
    async create() {
      return 1;
    },
    async update() {
      return 0;
    },
    async findVinculo() {
      return null;
    },
    async createVinculo() {
      return 1;
    },
    async reativarVinculo() {},
    async upsertVinculo() {
      return {
        vinculo: {
          id: 1,
          psicologo_id: 1,
          paciente_id: 1,
          ativo: true,
          data_inicio: new Date(),
          data_fim: null,
          criado_em: new Date(),
        },
        operacao: 'criado' as const,
      };
    },
    async withTransaction(fn) {
      return fn(patientRepo, {} as DbTransaction);
    },
  };

  const perfis: Record<string, TokenPayload> = {
    admin: { sub: 1, perfil_id: 1, perfil: 'administrador' },
    atendente: { sub: 2, perfil_id: 3, perfil: 'atendente' },
    psicologo: { sub: 3, perfil_id: 2, perfil: 'psicologo' },
  };

  const tokens: TokenService = {
    sign: () => 'token-de-teste',
    verify(token) {
      const payload = perfis[token];
      if (!payload) throw invalidToken();
      return payload;
    },
  };

  const app = createApp({
    users: userRepo,
    audit: auditRepo,
    psychologists: psychologistRepo,
    patients: patientRepo,
    tokens,
  });
  return { app, users, logs, userRepo };
}

const novoUsuario = {
  nome: 'Novo Usuario',
  email: 'novo@teste.local',
  perfil_id: 3,
  senha: 'SenhaDeTeste@123',
};

test('POST /api/auth/login retorna token sem senha_hash e registra LOGIN', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@teste.local', senha: 'SenhaDeTeste@123' });

  assert.equal(response.status, 200);
  assert.equal(response.body.token, 'token-de-teste');
  assert.equal(response.body.usuario.senha_hash, undefined);
  assert.equal(logs.at(-1)?.acao, 'LOGIN');
});

test('POST /api/auth/login com senha errada retorna 401 e registra LOGIN_FALHOU', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@teste.local', senha: 'senha-errada' });

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'INVALID_CREDENTIALS');
  assert.equal(logs.at(-1)?.acao, 'LOGIN_FALHOU');
});

test('POST /api/auth/logout com token válido retorna 204 e registra LOGOUT', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app).post('/api/auth/logout').set('Authorization', 'Bearer admin');

  assert.equal(response.status, 204);
  assert.equal(logs.at(-1)?.acao, 'LOGOUT');
  assert.equal(logs.at(-1)?.usuario_id, 1);
});

test('rota protegida sem token retorna 401', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/users');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'UNAUTHORIZED');
});

test('administrador consegue listar usuários', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/users').set('Authorization', 'Bearer admin');

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
});

test('psicólogo não consegue listar usuários', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/users').set('Authorization', 'Bearer psicologo');

  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, 'FORBIDDEN');
});

test('atendente lê usuários, mas não cria', async () => {
  const { app } = await makeApi();

  const list = await request(app).get('/api/users').set('Authorization', 'Bearer atendente');
  const create = await request(app)
    .post('/api/users')
    .set('Authorization', 'Bearer atendente')
    .send(novoUsuario);

  assert.equal(list.status, 200);
  assert.equal(create.status, 403);
  assert.equal(create.body.error.code, 'FORBIDDEN');
});

test('atendente não consegue atualizar usuário', async () => {
  const { app } = await makeApi();

  const response = await request(app)
    .patch('/api/users/1')
    .set('Authorization', 'Bearer atendente')
    .send({ situacao: 'bloqueado' });

  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, 'FORBIDDEN');
});

test('administrador cria e atualiza usuário sem retornar senha_hash', async () => {
  const { app, logs } = await makeApi();

  const created = await request(app)
    .post('/api/users')
    .set('Authorization', 'Bearer admin')
    .send(novoUsuario);

  assert.equal(created.status, 201);
  assert.equal(created.body.senha_hash, undefined);
  assert.equal(logs.at(-1)?.acao, 'CRIAR_USUARIO');

  const updated = await request(app)
    .patch('/api/users/1')
    .set('Authorization', 'Bearer admin')
    .send({ situacao: 'bloqueado' });

  assert.equal(updated.status, 200);
  assert.equal(updated.body.situacao, 'bloqueado');
  assert.equal(logs.at(-1)?.acao, 'ATUALIZAR_USUARIO');
});

test('GET /api/audit-logs é restrito a administrador', async () => {
  const { app } = await makeApi();

  const admin = await request(app)
    .get('/api/audit-logs')
    .set('Authorization', 'Bearer admin')
    .query({ limit: 10 });
  const atendente = await request(app).get('/api/audit-logs').set('Authorization', 'Bearer atendente');

  assert.equal(admin.status, 200);
  assert.ok(Array.isArray(admin.body));
  assert.equal(atendente.status, 403);
});

test('validação básica retorna 400 com código VALIDATION_ERROR', async () => {
  const { app } = await makeApi();

  const response = await request(app)
    .post('/api/users')
    .set('Authorization', 'Bearer admin')
    .send({ nome: 'x', email: 'invalido', perfil_id: 0, senha: '123' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});

test('erro de duplicidade do MySQL é mapeado para 409', async () => {
  const { app, userRepo } = await makeApi();

  userRepo.create = async () => {
    const error = new Error('duplicado') as Error & { code: string };
    error.code = 'ER_DUP_ENTRY';
    throw error;
  };

  const response = await request(app)
    .post('/api/users')
    .set('Authorization', 'Bearer admin')
    .send(novoUsuario);

  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'CONFLICT');
});

test('token inválido retorna 401 INVALID_TOKEN', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/users').set('Authorization', 'Bearer inexistente');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'INVALID_TOKEN');
});

test('rota inexistente retorna 404', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/nao-existe');

  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');
});
