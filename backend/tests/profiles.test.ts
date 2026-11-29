import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app';
import { createProfileService } from '../src/services/profiles';
import type {
  AuditEntry,
  AuditFilters,
  AuditRepository,
  AuditRow,
  DbTransaction,
  PatientRepository,
  ProfileRecord,
  ProfileRepository,
  PsychologistRepository,
  PsychologistView,
  TokenPayload,
  TokenService,
  UserRepository,
  UserWithHash,
} from '../src/types';

const catalogo: ProfileRecord[] = [
  { id: 3, nome: 'atendente', descricao: 'Realiza cadastros e consultas.' },
  { id: 1, nome: 'administrador', descricao: null },
  { id: 2, nome: 'psicologo', descricao: 'Acessa o próprio painel.' },
];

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

function makeProfileRepo(registros: ProfileRecord[] = catalogo): ProfileRepository {
  return {
    async list() {
      return registros;
    },
  };
}

async function makeApi(profileRepo: ProfileRepository = makeProfileRepo()) {
  const users: UserWithHash[] = [baseUser()];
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

  const tokensPorNome: Record<string, TokenPayload> = {
    admin: { sub: 1, perfil_id: 1, perfil: 'administrador' },
    atendente: { sub: 2, perfil_id: 3, perfil: 'atendente' },
    psicologo: { sub: 3, perfil_id: 2, perfil: 'psicologo' },
  };

  const tokens: TokenService = {
    sign: () => 'token-de-teste',
    verify(token) {
      const payload = tokensPorNome[token];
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
    profiles: profileRepo,
  });

  return { app };
}

test('administrador recebe o catálogo de perfis', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/profiles').set('Authorization', 'Bearer admin');

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
  assert.equal(response.body.length, 3);
});

test('a resposta contém somente id, nome e descricao', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/profiles').set('Authorization', 'Bearer admin');

  assert.deepEqual(Object.keys(response.body[0]), ['id', 'nome', 'descricao']);
  assert.equal(response.body[0].id, 1);
  assert.equal(response.body[0].nome, 'administrador');
  assert.equal(typeof response.body[1].descricao, 'string');
});

test('o catálogo é ordenado por id', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/profiles').set('Authorization', 'Bearer admin');

  assert.deepEqual(
    response.body.map((perfil: { id: number }) => perfil.id),
    [1, 2, 3]
  );
  assert.deepEqual(
    response.body.map((perfil: { nome: string }) => perfil.nome),
    ['administrador', 'psicologo', 'atendente']
  );
});

test('descrição nula é preservada', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/profiles').set('Authorization', 'Bearer admin');

  const administrador = response.body.find((perfil: { id: number }) => perfil.id === 1);
  assert.equal(administrador.descricao, null);
});

test('requisição sem autenticação recebe 401', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/profiles');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'UNAUTHORIZED');
});

test('perfil sem USER_WRITE recebe 403', async () => {
  const { app } = await makeApi();

  const atendente = await request(app)
    .get('/api/profiles')
    .set('Authorization', 'Bearer atendente');
  const psicologo = await request(app)
    .get('/api/profiles')
    .set('Authorization', 'Bearer psicologo');

  assert.equal(atendente.status, 403);
  assert.equal(atendente.body.error.code, 'FORBIDDEN');
  assert.equal(psicologo.status, 403);
  assert.equal(psicologo.body.error.code, 'FORBIDDEN');
});

test('catálogo vazio retorna array vazio', async () => {
  const { app } = await makeApi(makeProfileRepo([]));

  const response = await request(app).get('/api/profiles').set('Authorization', 'Bearer admin');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, []);
});

test('falha na consulta é tratada pelo handler padrão do backend', async () => {
  const repoComFalha: ProfileRepository = {
    async list() {
      throw new Error('falha de consulta');
    },
  };
  const { app } = await makeApi(repoComFalha);

  const response = await request(app).get('/api/profiles').set('Authorization', 'Bearer admin');

  assert.equal(response.status, 500);
  assert.equal(response.body.error.code, 'INTERNAL_ERROR');
});

test('perfil desconhecido no banco é rejeitado explicitamente', async () => {
  const { app } = await makeApi(
    makeProfileRepo([...catalogo, { id: 9, nome: 'desconhecido', descricao: null }])
  );

  const response = await request(app).get('/api/profiles').set('Authorization', 'Bearer admin');

  assert.equal(response.status, 500);
  assert.equal(response.body.error.code, 'INTERNAL_ERROR');
  assert.match(response.body.error.message, /Perfil desconhecido no catálogo: desconhecido/);
});

test('createProfileService rejeita perfil desconhecido com ApiError 500', async () => {
  const service = createProfileService({
    profiles: makeProfileRepo([{ id: 9, nome: 'outro', descricao: null }]),
  });

  await assert.rejects(
    () => service.list(),
    (error) => {
      const apiError = error as { status: number; code: string; message: string };
      return (
        apiError.status === 500 &&
        apiError.code === 'INTERNAL_ERROR' &&
        apiError.message.includes('outro')
      );
    }
  );
});
