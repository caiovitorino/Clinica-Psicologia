import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app';
import { pool } from '../src/config/database';
import { ApiError } from '../src/errors';
import { psychologistRepository } from '../src/repositories/psychologists';
import { patientRepository } from '../src/repositories/patients';
import { createAuditService } from '../src/services/audit';
import { createPatientService } from '../src/services/patients';
import type {
  AuditEntry,
  AuditFilters,
  AuditRepository,
  AuditRow,
  DbExecutor,
  DbTransaction,
  PatientCreateRecord,
  PatientRepository,
  PatientSituacao,
  PatientUpdateFields,
  PatientView,
  PsychologistRepository,
  PsychologistView,
  TokenPayload,
  TokenService,
  UserRepository,
  UserWithHash,
  VinculoView,
} from '../src/types';

interface StoredPatient {
  id: number;
  nome: string;
  email: string | null;
  telefone: string | null;
  data_nascimento: string;
  contato_emergencia: string | null;
  observacoes_administrativas: string | null;
  situacao: PatientSituacao;
  criado_por: number;
  criado_em: Date;
  atualizado_em: Date;
}

interface MakeApiOptions {
  falharVinculo?: boolean;
  falharAuditoria?: boolean;
  falharAuditoriaApos?: string;
}

interface FakeConnectionOptions {
  erroBegin?: Error;
  erroCommit?: Error;
  erroRollback?: Error;
}

function criarConexaoFake(options: FakeConnectionOptions = {}) {
  const eventos: string[] = [];
  const connection: DbTransaction = {
    async execute() {
      return [[], []] as [unknown, unknown];
    },
    async query() {
      return [[], []] as [unknown, unknown];
    },
    async beginTransaction() {
      eventos.push('begin');
      if (options.erroBegin) throw options.erroBegin;
    },
    async commit() {
      eventos.push('commit');
      if (options.erroCommit) throw options.erroCommit;
    },
    async rollback() {
      eventos.push('rollback');
      if (options.erroRollback) throw options.erroRollback;
    },
    release() {
      eventos.push('release');
    },
    destroy() {
      eventos.push('destroy');
    },
  };
  return { connection, eventos };
}

async function comPoolFake<T>(connection: DbTransaction, executar: () => Promise<T>): Promise<T> {
  const poolMutavel = pool as unknown as { getConnection: () => Promise<DbTransaction> };
  const original = poolMutavel.getConnection;
  poolMutavel.getConnection = async () => connection;
  try {
    return await executar();
  } finally {
    poolMutavel.getConnection = original;
  }
}

type QueryFake = DbExecutor['query'];

async function comPoolQueryFake<T>(query: QueryFake, executar: () => Promise<T>): Promise<T> {
  const poolMutavel = pool as unknown as { query: QueryFake };
  const original = poolMutavel.query;
  poolMutavel.query = query;
  try {
    return await executar();
  } finally {
    poolMutavel.query = original;
  }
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

async function makeApi(options: MakeApiOptions = {}) {
  const users: UserWithHash[] = [
    baseUser(),
    baseUser({
      id: 2,
      nome: 'Atendente',
      email: 'atendente@teste.local',
      perfil_id: 3,
      perfil: 'atendente',
    }),
    baseUser({
      id: 3,
      nome: 'Ana Souza',
      email: 'ana@teste.local',
      perfil_id: 2,
      perfil: 'psicologo',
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
      if (
        options.falharAuditoria ||
        (options.falharAuditoriaApos && entry.acao === options.falharAuditoriaApos)
      ) {
        throw new ApiError(500, 'INTERNAL_ERROR', 'Falha de auditoria');
      }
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

  const psychologistRecords: PsychologistView[] = [
    {
      id: 1,
      usuario_id: 3,
      crp: 'CRP-ANA',
      area_atuacao: 'Psicologia Clínica',
      telefone: null,
      minibio: null,
      criado_em: new Date(),
      atualizado_em: new Date(),
      usuario: {
        id: 3,
        nome: 'Ana Souza',
        email: 'ana@teste.local',
        perfil: 'psicologo',
        situacao: 'ativo',
      },
    },
    {
      id: 2,
      usuario_id: 4,
      crp: 'CRP-BRUNO',
      area_atuacao: 'Psicologia Clínica',
      telefone: null,
      minibio: null,
      criado_em: new Date(),
      atualizado_em: new Date(),
      usuario: {
        id: 4,
        nome: 'Bruno Lima',
        email: 'bruno@teste.local',
        perfil: 'psicologo',
        situacao: 'ativo',
      },
    },
  ];

  const executoresFindByUsuarioId: Array<DbExecutor | undefined> = [];
  const psychologistRepo: PsychologistRepository = {
    async list() {
      return psychologistRecords;
    },
    async findById(id) {
      return psychologistRecords.find((item) => item.id === id) ?? null;
    },
    async findByUsuarioId(usuarioId, executor) {
      executoresFindByUsuarioId.push(executor);
      return psychologistRecords.find((item) => item.usuario_id === usuarioId) ?? null;
    },
    async findByCrp() {
      return null;
    },
    async create() {
      return 1;
    },
  };

  const patients: StoredPatient[] = [
    {
      id: 1,
      nome: 'Marcos Alves',
      email: 'marcos@teste.local',
      telefone: '(71) 99999-0001',
      data_nascimento: '1990-01-10',
      contato_emergencia: 'Maria Alves',
      observacoes_administrativas: null,
      situacao: 'ativo',
      criado_por: 1,
      criado_em: new Date(),
      atualizado_em: new Date(),
    },
    {
      id: 2,
      nome: 'Juliana Castro',
      email: null,
      telefone: null,
      data_nascimento: '1988-02-20',
      contato_emergencia: null,
      observacoes_administrativas: null,
      situacao: 'ativo',
      criado_por: 2,
      criado_em: new Date(),
      atualizado_em: new Date(),
    },
    {
      id: 3,
      nome: 'Pedro Dias',
      email: 'pedro@teste.local',
      telefone: null,
      data_nascimento: '2000-03-30',
      contato_emergencia: null,
      observacoes_administrativas: null,
      situacao: 'ativo',
      criado_por: 1,
      criado_em: new Date(),
      atualizado_em: new Date(),
    },
    {
      id: 4,
      nome: 'Larissa Fonseca',
      email: 'larissa@teste.local',
      telefone: null,
      data_nascimento: '1992-04-15',
      contato_emergencia: null,
      observacoes_administrativas: null,
      situacao: 'ativo',
      criado_por: 1,
      criado_em: new Date(),
      atualizado_em: new Date(),
    },
    {
      id: 5,
      nome: 'Thiago Gomes',
      email: null,
      telefone: null,
      data_nascimento: '1985-05-25',
      contato_emergencia: null,
      observacoes_administrativas: null,
      situacao: 'inativo',
      criado_por: 2,
      criado_em: new Date(),
      atualizado_em: new Date(),
    },
  ];
  let nextPatientId = 6;

  const links: VinculoView[] = [
    {
      id: 1,
      psicologo_id: 1,
      paciente_id: 1,
      ativo: true,
      data_inicio: new Date(),
      data_fim: null,
      criado_em: new Date(),
    },
    {
      id: 2,
      psicologo_id: 1,
      paciente_id: 2,
      ativo: true,
      data_inicio: new Date(),
      data_fim: null,
      criado_em: new Date(),
    },
    {
      id: 3,
      psicologo_id: 2,
      paciente_id: 3,
      ativo: true,
      data_inicio: new Date(),
      data_fim: null,
      criado_em: new Date(),
    },
    {
      id: 4,
      psicologo_id: 1,
      paciente_id: 4,
      ativo: false,
      data_inicio: new Date(),
      data_fim: new Date(),
      criado_em: new Date(),
    },
  ];
  let nextVinculoId = 5;

  function snapshot() {
    return {
      patients: structuredClone(patients),
      links: structuredClone(links),
      logs: structuredClone(logs),
      nextPatientId,
      nextVinculoId,
    };
  }

  function restore(estado: ReturnType<typeof snapshot>) {
    patients.splice(0, patients.length, ...estado.patients);
    links.splice(0, links.length, ...estado.links);
    logs.splice(0, logs.length, ...estado.logs);
    nextPatientId = estado.nextPatientId;
    nextVinculoId = estado.nextVinculoId;
  }

  function toView(record: StoredPatient): PatientView {
    return {
      id: record.id,
      nome: record.nome,
      email: record.email,
      telefone: record.telefone,
      data_nascimento: new Date(`${record.data_nascimento}T00:00:00.000Z`),
      contato_emergencia: record.contato_emergencia,
      observacoes_administrativas: record.observacoes_administrativas,
      situacao: record.situacao,
      criado_em: record.criado_em,
      atualizado_em: record.atualizado_em,
    };
  }

  function canAccess(record: StoredPatient, access?: { psicologoId?: number }): boolean {
    if (access?.psicologoId === undefined) return true;
    return links.some(
      (link) =>
        link.paciente_id === record.id &&
        link.psicologo_id === access.psicologoId &&
        link.ativo
    );
  }

  const patientRepo: PatientRepository = {
    async list(access) {
      return patients.filter((patient) => canAccess(patient, access)).map(toView);
    },
    async findById(id, access) {
      const record = patients.find((patient) => patient.id === id);
      return record && canAccess(record, access) ? toView(record) : null;
    },
    async create(input: PatientCreateRecord) {
      const id = nextPatientId++;
      patients.push({
        id,
        ...input,
        situacao: 'ativo',
        criado_em: new Date(),
        atualizado_em: new Date(),
      });
      return id;
    },
    async update(id: number, fields: PatientUpdateFields, access) {
      const record = patients.find((patient) => patient.id === id);
      if (!record || !canAccess(record, access)) return 0;
      Object.assign(record, fields);
      record.atualizado_em = new Date();
      return 1;
    },
    async findVinculo(psicologoId, pacienteId) {
      return (
        links.find(
          (link) => link.psicologo_id === psicologoId && link.paciente_id === pacienteId
        ) ?? null
      );
    },
    async createVinculo(psicologoId, pacienteId) {
      const id = nextVinculoId++;
      links.push({
        id,
        psicologo_id: psicologoId,
        paciente_id: pacienteId,
        ativo: true,
        data_inicio: new Date(),
        data_fim: null,
        criado_em: new Date(),
      });
      return id;
    },
    async reativarVinculo(id) {
      const link = links.find((item) => item.id === id);
      if (!link) return;
      link.ativo = true;
      link.data_fim = null;
    },
    async upsertVinculo(psicologoId, pacienteId) {
      if (options.falharVinculo) {
        throw new ApiError(500, 'INTERNAL_ERROR', 'Falha de vínculo');
      }

      const existente = links.find(
        (link) => link.psicologo_id === psicologoId && link.paciente_id === pacienteId
      );
      if (existente) {
        const mudou = !existente.ativo || existente.data_fim !== null;
        existente.ativo = true;
        existente.data_fim = null;
        return {
          vinculo: { ...existente },
          operacao: mudou ? ('reativado' as const) : ('inalterado' as const),
        };
      }

      const id = nextVinculoId++;
      const vinculo: VinculoView = {
        id,
        psicologo_id: psicologoId,
        paciente_id: pacienteId,
        ativo: true,
        data_inicio: new Date(),
        data_fim: null,
        criado_em: new Date(),
      };
      links.push(vinculo);
      return { vinculo: { ...vinculo }, operacao: 'criado' as const };
    },
    async withTransaction(fn) {
      const estado = snapshot();
      try {
        return await fn(patientRepo, {} as DbTransaction);
      } catch (error) {
        restore(estado);
        throw error;
      }
    },
  };

  const audit = createAuditService(auditRepo);
  const service = createPatientService({ patients: patientRepo, psychologists: psychologistRepo, audit });

  const perfis: Record<string, TokenPayload> = {
    admin: { sub: 1, perfil_id: 1, perfil: 'administrador' },
    atendente: { sub: 2, perfil_id: 3, perfil: 'atendente' },
    ana: { sub: 3, perfil_id: 2, perfil: 'psicologo' },
    bruno: { sub: 4, perfil_id: 2, perfil: 'psicologo' },
    semRegistro: { sub: 9, perfil_id: 2, perfil: 'psicologo' },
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

  const app = createApp({
    users: userRepo,
    audit: auditRepo,
    psychologists: psychologistRepo,
    patients: patientRepo,
    tokens,
  });

  return { app, logs, patients, links, service, perfis, executoresFindByUsuarioId };
}

const novoPaciente = {
  nome: 'Clara Lima',
  email: 'clara@teste.local',
  telefone: '(71) 99999-0000',
  data_nascimento: '1995-04-10',
  contato_emergencia: 'Mae Clara',
  observacoes_administrativas: 'Atendimento inicial',
};

test('GET /api/patients lista todos os pacientes para administrador e atendente', async () => {
  const { app } = await makeApi();

  const admin = await request(app).get('/api/patients').set('Authorization', 'Bearer admin');
  const atendente = await request(app).get('/api/patients').set('Authorization', 'Bearer atendente');

  assert.equal(admin.status, 200);
  assert.equal(admin.body.length, 5);
  assert.equal(atendente.status, 200);
  assert.equal(atendente.body.length, 5);
  assert.equal(JSON.stringify(admin.body).includes('criado_por'), false);
  assert.equal(JSON.stringify(admin.body).includes('senha_hash'), false);
});

test('GET /api/patients isola psicólogos por vínculo ativo', async () => {
  const { app } = await makeApi();

  const ana = await request(app).get('/api/patients').set('Authorization', 'Bearer ana');
  const bruno = await request(app).get('/api/patients').set('Authorization', 'Bearer bruno');

  assert.equal(ana.status, 200);
  assert.deepEqual(ana.body.map((patient: PatientView) => patient.id), [1, 2]);
  assert.equal(bruno.status, 200);
  assert.deepEqual(bruno.body.map((patient: PatientView) => patient.id), [3]);
});

test('GET /api/patients/:id retina paciente de outro psicólogo e vínculo inativo', async () => {
  const { app } = await makeApi();

  const proprio = await request(app).get('/api/patients/1').set('Authorization', 'Bearer ana');
  const alheio = await request(app).get('/api/patients/3').set('Authorization', 'Bearer ana');
  const inativo = await request(app).get('/api/patients/4').set('Authorization', 'Bearer ana');
  const admin = await request(app).get('/api/patients/3').set('Authorization', 'Bearer admin');

  assert.equal(proprio.status, 200);
  assert.equal(proprio.body.id, 1);
  assert.equal(alheio.status, 404);
  assert.equal(alheio.body.error.code, 'NOT_FOUND');
  assert.equal(inativo.status, 404);
  assert.equal(admin.status, 200);
  assert.equal(admin.body.id, 3);
});

test('GET /api/patients exige autenticação e registro profissional para psicólogo', async () => {
  const { app } = await makeApi();

  const semToken = await request(app).get('/api/patients');
  const semRegistro = await request(app).get('/api/patients').set('Authorization', 'Bearer semRegistro');

  assert.equal(semToken.status, 401);
  assert.equal(semToken.body.error.code, 'UNAUTHORIZED');
  assert.equal(semRegistro.status, 403);
  assert.equal(semRegistro.body.error.code, 'FORBIDDEN');
});

test('POST /api/patients usa criado_por do token e ignora campos de controle enviados', async () => {
  const { app, logs, patients, links } = await makeApi();

  const response = await request(app)
    .post('/api/patients')
    .set('Authorization', 'Bearer admin')
    .send({
      ...novoPaciente,
      nome: '  Clara Lima  ',
      email: '  CLARA@TESTE.LOCAL  ',
      criado_por: 999,
      psicologo_id: 2,
      situacao: 'inativo',
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.id, 6);
  assert.equal(response.body.nome, 'Clara Lima');
  assert.equal(response.body.email, 'clara@teste.local');
  assert.equal(response.body.situacao, 'ativo');
  assert.equal(JSON.stringify(response.body).includes('criado_por'), false);

  const criado = patients.find((patient) => patient.id === 6);
  assert.equal(criado?.criado_por, 1);
  assert.equal(criado?.situacao, 'ativo');
  assert.equal(links.length, 4);
  assert.equal(logs.at(-1)?.acao, 'CRIAR_PACIENTE');
  assert.equal(logs.at(-1)?.usuario_id, 1);
  assert.equal(logs.at(-1)?.entidade, 'clientes_pacientes');
});

test('POST /api/patients permite atendente criar sem vínculo automático', async () => {
  const { app, patients, links } = await makeApi();

  const response = await request(app)
    .post('/api/patients')
    .set('Authorization', 'Bearer atendente')
    .send(novoPaciente);

  assert.equal(response.status, 201);
  assert.equal(patients.find((patient) => patient.id === 6)?.criado_por, 2);
  assert.equal(links.length, 4);
});

test('POST /api/patients cria vínculo automático para psicólogo', async () => {
  const { app, patients, links, logs } = await makeApi();

  const response = await request(app)
    .post('/api/patients')
    .set('Authorization', 'Bearer ana')
    .send(novoPaciente);

  assert.equal(response.status, 201);
  assert.equal(patients.find((patient) => patient.id === 6)?.criado_por, 3);

  const vinculo = links.find((link) => link.paciente_id === 6);
  assert.equal(vinculo?.psicologo_id, 1);
  assert.equal(vinculo?.ativo, true);
  assert.equal(vinculo?.data_fim, null);
  assert.equal(logs.at(-2)?.acao, 'CRIAR_PACIENTE');
  assert.equal(logs.at(-1)?.acao, 'CRIAR_VINCULO');
});

test('POST /api/patients valida payload e não registra auditoria em erro', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .post('/api/patients')
    .set('Authorization', 'Bearer admin')
    .send({ ...novoPaciente, data_nascimento: '10/04/1995' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.equal(logs.length, 0);
});

test('PATCH /api/patients/:id inativa paciente e registra auditoria sem expor controle', async () => {
  const { app, logs, patients } = await makeApi();

  const response = await request(app)
    .patch('/api/patients/1')
    .set('Authorization', 'Bearer admin')
    .send({
      nome: ' Marcos Atualizado ',
      situacao: 'inativo',
      criado_por: 999,
      atualizado_em: '2000-01-01T00:00:00.000Z',
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.nome, 'Marcos Atualizado');
  assert.equal(response.body.situacao, 'inativo');
  assert.equal(JSON.stringify(response.body).includes('criado_por'), false);

  const atualizado = patients.find((patient) => patient.id === 1);
  assert.equal(atualizado?.criado_por, 1);
  assert.equal(atualizado?.situacao, 'inativo');
  assert.notEqual(atualizado?.atualizado_em.toISOString(), '2000-01-01T00:00:00.000Z');

  const log = logs.at(-1);
  assert.equal(log?.acao, 'INATIVAR_PACIENTE');
  assert.equal(log?.entidade_id, 1);
  assert.deepEqual((log?.detalhes?.campos as string[]).sort(), ['nome', 'situacao']);
});

test('PATCH /api/patients/:id respeita vínculo e permite atendente', async () => {
  const { app, logs } = await makeApi();

  const proprio = await request(app)
    .patch('/api/patients/1')
    .set('Authorization', 'Bearer ana')
    .send({ telefone: '(71) 88888-0001' });
  const alheio = await request(app)
    .patch('/api/patients/3')
    .set('Authorization', 'Bearer ana')
    .send({ telefone: '(71) 88888-0002' });
  const inativo = await request(app)
    .patch('/api/patients/4')
    .set('Authorization', 'Bearer ana')
    .send({ telefone: '(71) 88888-0003' });
  const atendente = await request(app)
    .patch('/api/patients/3')
    .set('Authorization', 'Bearer atendente')
    .send({ telefone: '(71) 88888-0004' });

  assert.equal(proprio.status, 200);
  assert.equal(alheio.status, 404);
  assert.equal(inativo.status, 404);
  assert.equal(atendente.status, 200);
  assert.equal(logs.filter((log) => log.acao === 'ATUALIZAR_PACIENTE').length, 2);
});

test('PATCH /api/patients/:id rejeita corpo vazio', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .patch('/api/patients/1')
    .set('Authorization', 'Bearer admin')
    .send({});

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.equal(logs.length, 0);
});

test('vincular reativa vínculo inativo sem inserir duplicado e registra auditoria', async () => {
  const { links, logs, perfis, service } = await makeApi();

  const vinculo = await service.vincular(4, perfis.ana, '127.0.0.1');

  assert.equal(vinculo.id, 4);
  assert.equal(vinculo.ativo, true);
  assert.equal(vinculo.data_fim, null);
  assert.equal(links.length, 4);
  assert.equal(links.find((item) => item.id === 4)?.ativo, true);
  assert.equal(logs.at(-1)?.acao, 'REATIVAR_VINCULO');
  assert.equal(logs.at(-1)?.entidade, 'vinculos');
});

test('vincular cria novo vínculo quando o psicólogo não possui vínculo anterior', async () => {
  const { links, logs, perfis, service } = await makeApi();

  const vinculo = await service.vincular(1, perfis.bruno, '127.0.0.1');

  assert.equal(vinculo.psicologo_id, 2);
  assert.equal(vinculo.paciente_id, 1);
  assert.equal(vinculo.ativo, true);
  assert.equal(links.length, 5);
  assert.equal(logs.at(-1)?.acao, 'CRIAR_VINCULO');
});

test('Falha na criação do vínculo provoca rollback do paciente', async () => {
  const { app, logs, patients, links } = await makeApi({ falharVinculo: true });

  const response = await request(app)
    .post('/api/patients')
    .set('Authorization', 'Bearer ana')
    .send(novoPaciente);

  assert.equal(response.status, 500);
  assert.equal(response.body.error.code, 'INTERNAL_ERROR');
  assert.equal(patients.length, 5);
  assert.equal(patients.some((patient) => patient.id === 6), false);
  assert.equal(links.length, 4);
  assert.equal(logs.length, 0);
});

test('Falha na auditoria da criação provoca rollback do paciente', async () => {
  const { app, logs, patients } = await makeApi({ falharAuditoriaApos: 'CRIAR_PACIENTE' });

  const response = await request(app)
    .post('/api/patients')
    .set('Authorization', 'Bearer admin')
    .send(novoPaciente);

  assert.equal(response.status, 500);
  assert.equal(patients.length, 5);
  assert.equal(logs.length, 0);
});

test('Falha na auditoria da atualização provoca rollback da alteração', async () => {
  const { app, logs, patients } = await makeApi({ falharAuditoriaApos: 'ATUALIZAR_PACIENTE' });

  const response = await request(app)
    .patch('/api/patients/1')
    .set('Authorization', 'Bearer admin')
    .send({ telefone: '(71) 77777-0001' });

  assert.equal(response.status, 500);
  assert.equal(patients.find((patient) => patient.id === 1)?.telefone, '(71) 99999-0001');
  assert.equal(logs.length, 0);
});

test('PATCH /api/patients/:id com valores iguais retorna sucesso sem auditoria', async () => {
  const { app, logs, patients } = await makeApi();

  const response = await request(app)
    .patch('/api/patients/1')
    .set('Authorization', 'Bearer admin')
    .send({ nome: 'Marcos Alves' });

  assert.equal(response.status, 200);
  assert.equal(response.body.id, 1);
  assert.equal(response.body.nome, 'Marcos Alves');
  assert.equal(patients.find((patient) => patient.id === 1)?.nome, 'Marcos Alves');
  assert.equal(logs.length, 0);
});

test('PATCH /api/patients/:id de paciente inexistente retorna 404', async () => {
  const { app, logs } = await makeApi();

  const response = await request(app)
    .patch('/api/patients/999')
    .set('Authorization', 'Bearer admin')
    .send({ nome: 'Inexistente' });

  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');
  assert.equal(logs.length, 0);
});

test('Reativação de vínculo não gera duplicidade nem auditoria repetida', async () => {
  const { links, logs, perfis, service } = await makeApi();

  const primeira = await service.vincular(4, perfis.ana, '127.0.0.1');
  const segunda = await service.vincular(4, perfis.ana, '127.0.0.1');

  assert.equal(primeira.ativo, true);
  assert.equal(primeira.data_fim, null);
  assert.equal(segunda.ativo, true);
  assert.equal(segunda.data_fim, null);
  assert.equal(links.length, 4);
  assert.equal(links.filter((link) => link.psicologo_id === 1 && link.paciente_id === 4).length, 1);
  assert.equal(logs.filter((log) => log.acao === 'REATIVAR_VINCULO').length, 1);
});

test('withTransaction preserva erro do callback e libera conexão após rollback bem-sucedido', async () => {
  const erroOriginal = new Error('Falha no callback');
  const { connection, eventos } = criarConexaoFake();

  await assert.rejects(
    comPoolFake(connection, () =>
      patientRepository.withTransaction(async () => {
        throw erroOriginal;
      })
    ),
    (erro) => erro === erroOriginal
  );

  assert.deepEqual(eventos, ['begin', 'rollback', 'release']);
});

test('withTransaction preserva erro do callback, descarta conexão e não chama release quando rollback falha', async () => {
  const erroOriginal = new Error('Falha no callback');
  const { connection, eventos } = criarConexaoFake({
    erroRollback: new Error('Falha no rollback'),
  });

  await assert.rejects(
    comPoolFake(connection, () =>
      patientRepository.withTransaction(async () => {
        throw erroOriginal;
      })
    ),
    (erro) => erro === erroOriginal
  );

  assert.deepEqual(eventos, ['begin', 'rollback', 'destroy']);
  assert.equal(eventos.includes('release'), false);
});

test('withTransaction preserva erro de commit e tenta rollback antes de liberar conexão', async () => {
  const erroOriginal = new Error('Falha no commit');
  const { connection, eventos } = criarConexaoFake({ erroCommit: erroOriginal });

  await assert.rejects(
    comPoolFake(connection, () =>
      patientRepository.withTransaction(async () => 'valor')
    ),
    (erro) => erro === erroOriginal
  );

  assert.deepEqual(eventos, ['begin', 'commit', 'rollback', 'release']);
});

test('withTransaction preserva erro de commit e descarta conexão quando rollback também falha', async () => {
  const erroOriginal = new Error('Falha no commit');
  const { connection, eventos } = criarConexaoFake({
    erroCommit: erroOriginal,
    erroRollback: new Error('Falha no rollback'),
  });

  await assert.rejects(
    comPoolFake(connection, () =>
      patientRepository.withTransaction(async () => 'valor')
    ),
    (erro) => erro === erroOriginal
  );

  assert.deepEqual(eventos, ['begin', 'commit', 'rollback', 'destroy']);
  assert.equal(eventos.includes('release'), false);
});

test('withTransaction preserva erro de beginTransaction e libera conexão sem rollback', async () => {
  const erroOriginal = new Error('Falha no beginTransaction');
  const { connection, eventos } = criarConexaoFake({ erroBegin: erroOriginal });

  await assert.rejects(
    comPoolFake(connection, () =>
      patientRepository.withTransaction(async () => 'valor')
    ),
    (erro) => erro === erroOriginal
  );

  assert.deepEqual(eventos, ['begin', 'release']);
});

test('withTransaction libera conexão quando transação termina corretamente', async () => {
  const { connection, eventos } = criarConexaoFake();

  const resultado = await comPoolFake(connection, () =>
    patientRepository.withTransaction(async () => 'valor')
  );

  assert.equal(resultado, 'valor');
  assert.deepEqual(eventos, ['begin', 'commit', 'release']);
});

test('findByUsuarioId usa o executor fornecido quando presente', async () => {
  const row = {
    id: 7,
    usuario_id: 3,
    crp: 'CRP-7777',
    area_atuacao: 'Psicologia Clínica',
    telefone: null,
    minibio: null,
    criado_em: new Date(),
    atualizado_em: new Date(),
    usuario_nome: 'Ana Souza',
    usuario_email: 'ana@teste.local',
    usuario_perfil: 'psicologo',
    usuario_situacao: 'ativo',
  };
  let consultasExecutor = 0;
  const executor: DbExecutor = {
    async query() {
      consultasExecutor += 1;
      return [[row], []] as [unknown, unknown];
    },
    async execute() {
      return [[], []] as [unknown, unknown];
    },
  };

  await comPoolQueryFake(async () => {
    throw new Error('pool não deveria ser usado quando executor é fornecido');
  }, async () => {
    const resultado = await psychologistRepository.findByUsuarioId(3, executor);
    assert.equal(resultado?.id, 7);
    assert.equal(resultado?.usuario.id, 3);
  });

  assert.equal(consultasExecutor, 1);
});

test('findByUsuarioId continua usando pool quando executor não é fornecido', async () => {
  const row = {
    id: 7,
    usuario_id: 3,
    crp: 'CRP-7777',
    area_atuacao: 'Psicologia Clínica',
    telefone: null,
    minibio: null,
    criado_em: new Date(),
    atualizado_em: new Date(),
    usuario_nome: 'Ana Souza',
    usuario_email: 'ana@teste.local',
    usuario_perfil: 'psicologo',
    usuario_situacao: 'ativo',
  };
  let consultasPool = 0;

  await comPoolQueryFake(async () => {
    consultasPool += 1;
    return [[row], []] as [unknown, unknown];
  }, async () => {
    const resultado = await psychologistRepository.findByUsuarioId(3);
    assert.equal(resultado?.id, 7);
  });

  assert.equal(consultasPool, 1);
});

test('POST de psicólogo passa a conexão transacional para findByUsuarioId ao criar vínculo', async () => {
  const { app, executoresFindByUsuarioId } = await makeApi();

  const response = await request(app)
    .post('/api/patients')
    .set('Authorization', 'Bearer ana')
    .send(novoPaciente);

  assert.equal(response.status, 201);
  assert.equal(executoresFindByUsuarioId.length, 2);
  assert.equal(executoresFindByUsuarioId[0], undefined);
  assert.ok(executoresFindByUsuarioId[1]);
});
