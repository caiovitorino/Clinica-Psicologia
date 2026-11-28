import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Carrega .env do diretório de execução e, se não existir, do diretório pai.
 * Isso evita depender de onde o npm/node foi iniciado.
 */
const candidates = [path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '..', '.env')];

for (const candidate of candidates) {
  if (fs.existsSync(candidate)) dotenv.config({ path: candidate });
}

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value.trim();
}

function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Variável de ambiente inválida: ${name}. Use um inteiro positivo.`);
  }
  return value;
}

function jwtSecret(): string {
  const value = required('JWT_SECRET');
  if (value.length < 32 || /troque/i.test(value)) {
    throw new Error('JWT_SECRET inválido: use um valor longo, aleatório e diferente do placeholder.');
  }
  return value;
}

export const env = {
  DB_HOST: required('DB_HOST'),
  DB_PORT: positiveInteger('DB_PORT', 3306),
  DB_USER: required('DB_USER'),
  DB_PASSWORD: required('DB_PASSWORD'),
  DB_NAME: required('DB_NAME'),
  PORT: positiveInteger('PORT', 3000),
  JWT_SECRET: jwtSecret(),
  JWT_EXPIRES_IN: required('JWT_EXPIRES_IN'),
} as const;
