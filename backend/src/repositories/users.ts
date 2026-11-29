import { pool } from '../config/database';
import type { Perfil, SafeUser, Situacao, UserRepository, UserUpdateFields, UserWithHash } from '../types';

interface Row {
  id: number;
  nome: string;
  email: string;
  perfil_id: number;
  perfil: Perfil;
  situacao: Situacao;
  ultimo_login: Date | null;
  criado_em: Date;
  atualizado_em: Date;
  senha_hash?: string;
}

const BASE_SELECT = `
  SELECT u.id, u.nome, u.email, u.perfil_id, p.nome AS perfil,
         u.situacao, u.ultimo_login, u.criado_em, u.atualizado_em
  FROM usuarios u
  JOIN perfis p ON p.id = u.perfil_id
`;

function toSafe(row: Row): SafeUser {
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    perfil_id: row.perfil_id,
    perfil: row.perfil,
    situacao: row.situacao,
    ultimo_login: row.ultimo_login,
    criado_em: row.criado_em,
    atualizado_em: row.atualizado_em,
  };
}

export const userRepository: UserRepository = {
  async findByEmail(email) {
    const [rows] = await pool.query(
      `SELECT u.id, u.nome, u.email, u.perfil_id, p.nome AS perfil,
              u.situacao, u.ultimo_login, u.criado_em, u.atualizado_em, u.senha_hash
       FROM usuarios u
       JOIN perfis p ON p.id = u.perfil_id
       WHERE u.email = ? LIMIT 1`,
      [email]
    );
    const row = (rows as Row[])[0];
    if (!row) return null;
    return { ...toSafe(row), senha_hash: row.senha_hash as string };
  },

  async findById(id) {
    const [rows] = await pool.query(`${BASE_SELECT} WHERE u.id = ? LIMIT 1`, [id]);
    const row = (rows as Row[])[0];
    return row ? toSafe(row) : null;
  },

  async list() {
    const [rows] = await pool.query(`${BASE_SELECT} ORDER BY u.id`);
    return (rows as Row[]).map(toSafe);
  },

  async create(input) {
    const [result] = await pool.execute(
      'INSERT INTO usuarios (perfil_id, nome, email, senha_hash, situacao) VALUES (?, ?, ?, ?, ?)',
      [input.perfil_id, input.nome, input.email, input.senha_hash, 'ativo']
    );
    return Number((result as { insertId: number }).insertId);
  },

  async update(id, fields) {
    const allowed: (keyof UserUpdateFields)[] = ['nome', 'email', 'perfil_id', 'situacao'];
    const entries = allowed
      .filter((key) => fields[key] !== undefined)
      .map((key) => [key, fields[key]] as const);

    if (entries.length === 0) return 0;

    const sets = entries.map(([key]) => `${key} = ?`).join(', ');
    const values = entries.map(([, value]) => value) as (string | number)[];
    const [result] = await pool.execute(`UPDATE usuarios SET ${sets} WHERE id = ?`, [...values, id]);
    return (result as { affectedRows: number }).affectedRows;
  },

  async updateUltimoLogin(id) {
    await pool.execute('UPDATE usuarios SET ultimo_login = NOW() WHERE id = ?', [id]);
  },
};
