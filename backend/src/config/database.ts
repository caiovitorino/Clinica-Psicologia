import mysql from 'mysql2/promise';
import 'dotenv/config';

/**
 * Pool de conexões com o MySQL.
 * As credenciais vêm do arquivo .env (veja .env.example) e nunca ficam no código.
 *
 * Dependências: npm i mysql2 dotenv
 */
const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;

if (!DB_HOST || !DB_USER || !DB_NAME) {
  throw new Error(
    'Variáveis de banco ausentes. Copie .env.example para .env e preencha DB_HOST, DB_USER, DB_PASSWORD e DB_NAME.'
  );
}

export const pool = mysql.createPool({
  host: DB_HOST,
  port: Number(DB_PORT ?? 3306),
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  dateStrings: false,
});

/** Teste rápido de conexão, útil para chamar ao iniciar o servidor. */
export async function testarConexao(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
    console.log(`[db] Conectado ao banco "${DB_NAME}" em ${DB_HOST}:${DB_PORT ?? 3306}`);
  } finally {
    conn.release();
  }
}
