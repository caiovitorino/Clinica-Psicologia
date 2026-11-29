import { pool } from '../config/database';
import type { AuditEntry, AuditFilters, AuditRepository, AuditRow, DbExecutor } from '../types';

interface Row {
  id: number;
  usuario_id: number | null;
  acao: string;
  entidade: string | null;
  entidade_id: number | null;
  detalhes: unknown;
  ip_origem: string | null;
  criado_em: Date;
}

function parseDetails(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object') return value as Record<string, unknown>;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

export const auditRepository: AuditRepository = {
  async insert(entry: AuditEntry, executor?: DbExecutor) {
    const executorAtual = executor ?? (pool as unknown as DbExecutor);
    await executorAtual.execute(
      `INSERT INTO logs_acoes
        (usuario_id, acao, entidade, entidade_id, detalhes, ip_origem)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        entry.usuario_id,
        entry.acao,
        entry.entidade ?? null,
        entry.entidade_id ?? null,
        JSON.stringify(entry.detalhes ?? {}),
        entry.ip_origem ?? null,
      ]
    );
  },

  async list(filters: AuditFilters) {
    const conditions: string[] = [];
    const values: (string | number)[] = [];

    if (filters.usuario_id !== undefined) {
      conditions.push('usuario_id = ?');
      values.push(filters.usuario_id);
    }
    if (filters.acao) {
      conditions.push('acao = ?');
      values.push(filters.acao);
    }
    if (filters.entidade) {
      conditions.push('entidade = ?');
      values.push(filters.entidade);
    }
    if (filters.de) {
      conditions.push('criado_em >= ?');
      values.push(filters.de.replace('T', ' '));
    }
    if (filters.ate) {
      conditions.push('criado_em <= ?');
      values.push(filters.ate.replace('T', ' '));
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT id, usuario_id, acao, entidade, entidade_id, detalhes, ip_origem, criado_em
      FROM logs_acoes
      ${where}
      ORDER BY criado_em DESC, id DESC
      LIMIT ? OFFSET ?
    `;
    values.push(filters.limit, filters.offset);

    const [rows] = await pool.query(sql, values);
    return (rows as Row[]).map((row) => ({
      id: row.id,
      usuario_id: row.usuario_id,
      acao: row.acao,
      entidade: row.entidade,
      entidade_id: row.entidade_id,
      detalhes: parseDetails(row.detalhes),
      ip_origem: row.ip_origem,
      criado_em: row.criado_em,
    })) as AuditRow[];
  },
};
