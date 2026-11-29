import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app';
import type {
  AuditEntry,
  AuditFilters,
  AuditRepository,
  AuditRow,
  PsychologistCreateInput,
  PsychologistRepository,
  PsychologistView,
  TokenPayload,
  TokenService,
  UserRepository,
  UserWithHash,
} from '../src/types';

interface StoredPsychologist extends PsychologistCreateInput {
  id: number;
  telefone: string | null;
  minibio: string | null;
  criado_em: Date;
  atualizado_em: Date;
}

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

async function makeApi() {
  const users: UserWithHash[] = [
    baseUser(),
    baseUser({
      id: 2,
      nome: 'Ana Souza',
      email: 'ana@teste.local',
      perfil_id: 2,
      perfil: 'psicologo',
    }),
    baseUser({
      id: 3,
      nome: 'Atendente',
      email: 'atendente@teste.local',
      perfil_id: 3,
      perfil: 'atendente',
    }),
    baseUser({
      id: 4,
      nome: 'Bruno Lima',
      email: 'bruno@teste.local',
      perfil_id: 2,
      perfil: 'psicologo',
    }),
  ];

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

  const records: StoredPsychologist[] = [
    {
      id: 1,
      usuario_id: 2,
      crp: 'CRP-00001',
      area_atuacao: 'Psicologia Clínica',
      telefone: null,
      minibio: null,
      criado_em: new Date(),
      atualizado_em: new Date(),
    },
  ];
  let nextId = 2;

  function toView(record: StoredPsychologist): PsychologistView {
    const usuario = users.find((user) => user.id === record.usuario_id);
    if (!usuario) throw new Error('Usuário de teste não encontrado');
    return {
      id: record.id,
      usuario_id: record.usuario_id,
      crp: record.crp,
      area_atuacao: record.area_atuacao,
      telefone: record.telefone,
      minibio: record.minibio,
      criado_em: record.criado_em,
      atualizado_em: record.atualizado_em,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
        situacao: usuario.situacao,
      },
    };
  }

  const psychologistRepo: PsychologistRepository = {
    async list() {
      return records.map(toView);
    },
    async findById(id) {
      const record = records.find((item) => item.id === id);
      return record ? toView(record) : null;
    },
    async findByUsuarioId(usuarioId) {
      const record = records.find((item) => item.usuario_id === usuarioId);
      return record ? toView(record) : null;
    },
    async findByCrp(crp) {
      const record = records.find((item) => item.crp === crp);
      return record ? toView(record) : null;
    },
    async create(input) {
      const id = nextId++;
      records.push({
        id,
        ...input,
        telefone: null,
        minibio: null,
        criado_em: new Date(),
        atualizado_em: new Date(),
      });
      return id;
    },
  };

  const perfis: Record<string, TokenPayload> = {
    admin: { sub: 1, perfil_id: 1, perfil: 'administrador' },
    atendente: { sub: 3, perfil_id: 3, perfil: 'atendente' },
    psicologo: { sub: 2, perfil_id: 2, perfil: 'psicologo' },
  };

  const tokens: TokenService = {
    sign: () => 'token-de-teste',
    verify(token) {
      const payload = perfis[token];
      if (!payload) {
        const error = new Error('Token inválido');
        error.name = 'JsonWebTokenError';
        throw error;
      }
      return payload;
    },
  };

  const app = createApp({ users: userRepo, audit: auditRepo, psychologists: psychologistRepo, tokens });
  return { app, logs, records };
}

test('GET /api/psychologists lista psicólogos com dados públicos do usuário e sem dados sensíveis', async () => {
  const { app } = await makeApi();

  const response = await request(app)
    .get('/api/psychologists')
    .set('Authorization', 'Bearer admin');

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
  assert.equal(response.body.length, 1);
  assert.equal(response.body[0].id, 1);
  assert.equal(response.body[0].usuario_id, 2);
  assert.equal(response.body[0].crp, 'CRP-00001');
  assert.equal(response.body[0].usuario.id, 2);
  assert.equal(response.body[0].usuario.nome, 'Ana Souza');
  assert.equal(response.body[0].usuario.perfil, 'psicologo');
  assert.equal(JSON.stringify(response.body).includes('senha_hash'), false);
  assert.equal(JSON.stringify(response.body).includes('"senha"'), false);
  assert.equal(JSON.stringify(response.body).includes('"token"'), false);
});

test('GET /api/psychologists permite leitura de atendente', async () => {
  const { app } = await makeApi();

  const response = await request(app)
    .get('/api/psychologists')
    .set('Authorization', 'Bearer atendente');

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
});

test('GET /api/psychologists exige autenticação', async () => {
  const { app } = await makeApi();

  const response = await request(app).get('/api/psychologists');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'UNAUTHORIZED');
});

test('GET /api/psychologists nega perfil de psicólogo', async () => {
  const { app } = await makeApi();

  const response = await request(app)
    .get('/api/psychologists')
    .set('Authorization', 'Bearer psicologo');

  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, 'FORBIDDEN');
});

test('POST /api/psychologists cadastra dados profissionais e registra auditoria', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/psychologists')
    .set('Authorization', 'Bearer admin')
    .send({
      usuario_id: 4,
      crp: '  CRP-12345  ',
      area_atuacao: '  Psicologia Clínica  ',
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.id, 2);
  assert.equal(response.body.usuario_id, 4);
  assert.equal(response.body.crp, 'CRP-12345');
  assert.equal(response.body.area_atuacao, 'Psicologia Clínica');
  assert.equal(response.body.usuario.id, 4);
  assert.equal(response.body.usuario.nome, 'Bruno Lima');
  assert.equal(JSON.stringify(response.body).includes('senha_hash'), false);

  const log = logs.at(-1);
  assert.equal(log?.acao, 'CRIAR_PSICOLOGO');
  assert.equal(log?.usuario_id, 1);
  assert.equal(log?.entidade, 'psicologos');
  assert.equal(log?.entidade_id, 2);
  assert.deepEqual(log?.detalhes, { usuario_id: 4, crp: 'CRP-12345' });
});

test('POST /api/psychologists rejeita usuário inexistente', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/psychologists')
    .set('Authorization', 'Bearer admin')
    .send({ usuario_id: 999, crp: 'CRP-99999', area_atuacao: 'Psicologia Clínica' });

  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');
  assert.equal(logs.length, 0);
});

test('POST /api/psychologists rejeita usuário com perfil diferente de psicólogo', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/psychologists')
    .set('Authorization', 'Bearer admin')
    .send({ usuario_id: 3, crp: 'CRP-88888', area_atuacao: 'Psicologia Clínica' });

  assert.equal(response.status, 422);
  assert.equal(response.body.error.code, 'INVALID_DATA');
  assert.equal(logs.length, 0);
});

test('POST /api/psychologists rejeita usuário já cadastrado como psicólogo', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/psychologists')
    .set('Authorization', 'Bearer admin')
    .send({ usuario_id: 2, crp: 'CRP-77777', area_atuacao: 'Psicologia Clínica' });

  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'CONFLICT');
  assert.equal(logs.length, 0);
});

test('POST /api/psychologists rejeita CRP duplicado', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/psychologists')
    .set('Authorization', 'Bearer admin')
    .send({ usuario_id: 4, crp: 'CRP-00001', area_atuacao: 'Psicologia Clínica' });

  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'CONFLICT');
  assert.equal(logs.length, 0);
});

test('POST /api/psychologists valida os campos enviados', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/psychologists')
    .set('Authorization', 'Bearer admin')
    .send({ usuario_id: 0, crp: '', area_atuacao: 'A' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.equal(logs.length, 0);
});

test('POST /api/psychologists exige autenticação', async () => {
  const { app } = await makeApi();

  const response = await request(app)
    .post('/api/psychologists')
    .send({ usuario_id: 4, crp: 'CRP-12345', area_atuacao: 'Psicologia Clínica' });

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'UNAUTHORIZED');
});

test('POST /api/psychologists nega escrita para atendente e psicólogo', async () => {
  const { app } = await makeApi();

  const atendente = await request(app)
    .post('/api/psychologists')
    .set('Authorization', 'Bearer atendente')
    .send({ usuario_id: 4, crp: 'CRP-12345', area_atuacao: 'Psicologia Clínica' });

  const psicologo = await request(app)
    .post('/api/psychologists')
    .set('Authorization', 'Bearer psicologo')
    .send({ usuario_id: 4, crp: 'CRP-12345', area_atuacao: 'Psicologia Clínica' });

  assert.equal(atendente.status, 403);
  assert.equal(atendente.body.error.code, 'FORBIDDEN');
  assert.equal(psicologo.status, 403);
  assert.equal(psicologo.body.error.code, 'FORBIDDEN');
});
