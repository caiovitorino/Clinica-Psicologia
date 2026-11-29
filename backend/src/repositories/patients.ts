import { pool } from '../config/database';
import type {
  DbExecutor,
  DbTransaction,
  PatientAccess,
  PatientCreateRecord,
  PatientRepository,
  PatientSituacao,
  PatientUpdateFields,
  PatientView,
  VinculoView,
} from '../types';

interface Row {
  id: number;
  nome: string;
  email: string | null;
  telefone: string | null;
  data_nascimento: Date;
  contato_emergencia: string | null;
  observacoes_administrativas: string | null;
  situacao: PatientSituacao;
  criado_em: Date;
  atualizado_em: Date;
}

interface VinculoRow {
  id: number;
  psicologo_id: number;
  paciente_id: number;
  ativo: number | boolean;
  data_inicio: Date;
  data_fim: Date | null;
  criado_em: Date;
}

const BASE_SELECT = `
  SELECT DISTINCT p.id, p.nome, p.email, p.telefone, p.data_nascimento,
         p.contato_emergencia, p.observacoes_administrativas, p.situacao,
         p.criado_em, p.atualizado_em
  FROM clientes_pacientes p
`;

const UPDATE_FIELDS: (keyof PatientUpdateFields)[] = [
  'nome',
  'email',
  'telefone',
  'data_nascimento',
  'contato_emergencia',
  'observacoes_administrativas',
  'situacao',
];

function accessCondition(access: PatientAccess | undefined): string {
  if (!access || access.psicologoId === undefined) return '';
  return 'EXISTS (SELECT 1 FROM vinculos v WHERE v.paciente_id = p.id AND v.psicologo_id = ? AND v.ativo = 1)';
}

function accessValues(access: PatientAccess | undefined): number[] {
  return access?.psicologoId === undefined ? [] : [access.psicologoId];
}

function toView(row: Row): PatientView {
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    telefone: row.telefone,
    data_nascimento: row.data_nascimento,
    contato_emergencia: row.contato_emergencia,
    observacoes_administrativas: row.observacoes_administrativas,
    situacao: row.situacao,
    criado_em: row.criado_em,
    atualizado_em: row.atualizado_em,
  };
}

function toVinculo(row: VinculoRow): VinculoView {
  return {
    id: row.id,
    psicologo_id: row.psicologo_id,
    paciente_id: row.paciente_id,
    ativo: Boolean(row.ativo),
    data_inicio: row.data_inicio,
    data_fim: row.data_fim,
    criado_em: row.criado_em,
  };
}

function makePatientRepository(defaultExecutor?: DbExecutor): PatientRepository {
  const ex = (override?: DbExecutor): DbExecutor =>
    override ?? defaultExecutor ?? (pool as unknown as DbExecutor);

  const repo: PatientRepository = {
    async list(access, executor) {
      const condition = accessCondition(access);
      const sql = condition
        ? `${BASE_SELECT} WHERE ${condition} ORDER BY p.id`
        : `${BASE_SELECT} ORDER BY p.id`;
      const [rows] = await ex(executor).query(sql, accessValues(access));
      return (rows as Row[]).map(toView);
    },

    async findById(id, access, executor) {
      const condition = accessCondition(access);
      const sql = `${BASE_SELECT} WHERE p.id = ?${condition ? ` AND ${condition}` : ''} LIMIT 1`;
      const [rows] = await ex(executor).query(sql, [id, ...accessValues(access)]);
      const row = (rows as Row[])[0];
      return row ? toView(row) : null;
    },

    async create(input: PatientCreateRecord, executor) {
      const [result] = await ex(executor).execute(
        `INSERT INTO clientes_pacientes
           (nome, email, telefone, data_nascimento, contato_emergencia,
            observacoes_administrativas, criado_por)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          input.nome,
          input.email ?? null,
          input.telefone ?? null,
          input.data_nascimento,
          input.contato_emergencia ?? null,
          input.observacoes_administrativas ?? null,
          input.criado_por,
        ]
      );
      return Number((result as { insertId: number }).insertId);
    },

    async update(id, fields, access, executor) {
      const entries = UPDATE_FIELDS
        .filter((key) => fields[key] !== undefined)
        .map((key) => [key, fields[key]] as const);

      if (entries.length === 0) return 0;

      const sets = entries.map(([key]) => `${key} = ?`).join(', ');
      const condition = accessCondition(access);
      const values: (string | number | null)[] = [
        ...entries.map(([, value]) => (value ?? null) as string | number | null),
        id,
        ...accessValues(access),
      ];
      const sql = `UPDATE clientes_pacientes p SET ${sets} WHERE p.id = ?${condition ? ` AND ${condition}` : ''}`;

      const [result] = await ex(executor).execute(sql, values);
      return (result as { affectedRows: number }).affectedRows;
    },

    async findVinculo(psicologoId, pacienteId, executor) {
      const [rows] = await ex(executor).query(
        `SELECT id, psicologo_id, paciente_id, ativo, data_inicio, data_fim, criado_em
         FROM vinculos
         WHERE psicologo_id = ? AND paciente_id = ? LIMIT 1`,
        [psicologoId, pacienteId]
      );
      const row = (rows as VinculoRow[])[0];
      return row ? toVinculo(row) : null;
    },

    async createVinculo(psicologoId, pacienteId, executor) {
      const [result] = await ex(executor).execute(
        'INSERT INTO vinculos (psicologo_id, paciente_id, ativo, data_inicio) VALUES (?, ?, 1, CURRENT_DATE)',
        [psicologoId, pacienteId]
      );
      return Number((result as { insertId: number }).insertId);
    },

    async reativarVinculo(id, executor) {
      await ex(executor).execute('UPDATE vinculos SET ativo = 1, data_fim = NULL WHERE id = ?', [id]);
    },

    async upsertVinculo(psicologoId, pacienteId, executor) {
      const executorAtual = ex(executor);
      const [result] = await executorAtual.execute(
        `INSERT INTO vinculos (psicologo_id, paciente_id, ativo, data_inicio)
         VALUES (?, ?, 1, CURRENT_DATE)
         ON DUPLICATE KEY UPDATE ativo = 1, data_fim = NULL`,
        [psicologoId, pacienteId]
      );

      const affectedRows = (result as { affectedRows?: number }).affectedRows ?? 0;
      const vinculo = await repo.findVinculo(psicologoId, pacienteId, executorAtual);
      if (!vinculo) throw new Error('Vínculo não encontrado após upsert');

      const operacao = affectedRows === 1 ? 'criado' : affectedRows >= 2 ? 'reativado' : 'inalterado';
      return { vinculo, operacao };
    },

    async withTransaction(fn) {
      const connection = (await pool.getConnection()) as unknown as DbTransaction;
      let transacaoIniciada = false;
      let conexaoDescartada = false;
      try {
        await connection.beginTransaction();
        transacaoIniciada = true;
        const result = await fn(makePatientRepository(connection), connection);
        await connection.commit();
        return result;
      } catch (error) {
        if (transacaoIniciada) {
          try {
            await connection.rollback();
          } catch {
            conexaoDescartada = true;
            try {
              (connection as unknown as { destroy(): void }).destroy();
            } catch {}
          }
        }
        throw error;
      } finally {
        if (!conexaoDescartada) {
          try {
            connection.release();
          } catch {}
        }
      }
    },
  };

  return repo;
}

export const patientRepository = makePatientRepository();
