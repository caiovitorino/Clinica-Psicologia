import { pool } from '../config/database';
import type {
  DbExecutor,
  Perfil,
  PsychologistCreateInput,
  PsychologistRepository,
  PsychologistView,
  Situacao,
} from '../types';

interface Row {
  id: number;
  usuario_id: number;
  crp: string;
  area_atuacao: string;
  telefone: string | null;
  minibio: string | null;
  criado_em: Date;
  atualizado_em: Date;
  usuario_nome: string;
  usuario_email: string;
  usuario_perfil: Perfil;
  usuario_situacao: Situacao;
}

const BASE_SELECT = `
  SELECT ps.id, ps.usuario_id, ps.crp, ps.area_atuacao, ps.telefone, ps.minibio,
         ps.criado_em, ps.atualizado_em,
         u.nome AS usuario_nome, u.email AS usuario_email,
         p.nome AS usuario_perfil, u.situacao AS usuario_situacao
  FROM psicologos ps
  JOIN usuarios u ON u.id = ps.usuario_id
  JOIN perfis p ON p.id = u.perfil_id
`;

function toView(row: Row): PsychologistView {
  return {
    id: row.id,
    usuario_id: row.usuario_id,
    crp: row.crp,
    area_atuacao: row.area_atuacao,
    telefone: row.telefone,
    minibio: row.minibio,
    criado_em: row.criado_em,
    atualizado_em: row.atualizado_em,
    usuario: {
      id: row.usuario_id,
      nome: row.usuario_nome,
      email: row.usuario_email,
      perfil: row.usuario_perfil,
      situacao: row.usuario_situacao,
    },
  };
}

export const psychologistRepository: PsychologistRepository = {
  async list() {
    const [rows] = await pool.query(`${BASE_SELECT} ORDER BY ps.id`);
    return (rows as Row[]).map(toView);
  },

  async findById(id) {
    const [rows] = await pool.query(`${BASE_SELECT} WHERE ps.id = ? LIMIT 1`, [id]);
    const row = (rows as Row[])[0];
    return row ? toView(row) : null;
  },

  async findByUsuarioId(usuarioId, executor) {
    const executorAtual: DbExecutor = executor ?? (pool as unknown as DbExecutor);
    const [rows] = await executorAtual.query(
      `${BASE_SELECT} WHERE ps.usuario_id = ? LIMIT 1`,
      [usuarioId]
    );
    const row = (rows as Row[])[0];
    return row ? toView(row) : null;
  },

  async findByCrp(crp) {
    const [rows] = await pool.query(`${BASE_SELECT} WHERE ps.crp = ? LIMIT 1`, [crp]);
    const row = (rows as Row[])[0];
    return row ? toView(row) : null;
  },

  async create(input: PsychologistCreateInput) {
    const [result] = await pool.execute(
      'INSERT INTO psicologos (usuario_id, crp, area_atuacao) VALUES (?, ?, ?)',
      [input.usuario_id, input.crp, input.area_atuacao]
    );
    return Number((result as { insertId: number }).insertId);
  },
};
