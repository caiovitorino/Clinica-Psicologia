import { pool } from '../config/database';
import type { ProfileRecord, ProfileRepository } from '../types';

interface Row {
  id: number;
  nome: string;
  descricao: string | null;
}

export const profileRepository: ProfileRepository = {
  async list() {
    const [rows] = await pool.query('SELECT id, nome, descricao FROM perfis ORDER BY id');
    return (rows as Row[]).map((row) => ({
      id: row.id,
      nome: row.nome,
      descricao: row.descricao ?? null,
    }));
  },
};
