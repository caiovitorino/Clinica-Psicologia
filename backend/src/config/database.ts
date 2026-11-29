import mysql from 'mysql2/promise';
import { env } from './env';

/**
 * Pool de conexões com o MySQL.
 * As credenciais vêm do arquivo .env (veja .env.example) e nunca ficam no código.
 * A validação centralizada das variáveis está em config/env.ts.
 */
export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  timezone: 'Z',
  dateStrings: false,
});

export async function closePool(): Promise<void> {
  await pool.end();
}

/** Teste rápido de conexão, útil para chamar ao iniciar o servidor. */
export async function testarConexao(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
    console.log(`[db] Conectado ao banco "${env.DB_NAME}" em ${env.DB_HOST}:${env.DB_PORT}`);
  } finally {
    conn.release();
  }
}
