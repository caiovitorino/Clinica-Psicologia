import type { Request } from 'express';

export type Perfil = 'administrador' | 'psicologo' | 'atendente';
export type Situacao = 'ativo' | 'inativo' | 'bloqueado';

export interface TokenPayload {
  sub: number;
  perfil_id: number;
  perfil: Perfil;
  iat?: number;
  exp?: number;
}

export interface SafeUser {
  id: number;
  nome: string;
  email: string;
  perfil_id: number;
  perfil: Perfil;
  situacao: Situacao;
  ultimo_login: Date | null;
  criado_em: Date;
  atualizado_em: Date;
}

export interface UserWithHash extends SafeUser {
  senha_hash: string;
}

export type UserUpdateFields = Partial<Pick<SafeUser, 'nome' | 'email' | 'perfil_id' | 'situacao'>>;

export interface AuditEntry {
  usuario_id: number | null;
  acao: string;
  entidade?: string | null;
  entidade_id?: number | null;
  detalhes?: Record<string, unknown>;
  ip_origem?: string | null;
}

export interface AuditRow extends AuditEntry {
  id: number;
  criado_em: Date;
}

export interface AuditFilters {
  usuario_id?: number;
  acao?: string;
  entidade?: string;
  de?: string;
  ate?: string;
  limit: number;
  offset: number;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserWithHash | null>;
  findById(id: number): Promise<SafeUser | null>;
  list(): Promise<SafeUser[]>;
  create(input: { nome: string; email: string; perfil_id: number; senha_hash: string }): Promise<number>;
  update(id: number, fields: UserUpdateFields): Promise<number>;
  updateUltimoLogin(id: number): Promise<void>;
}

export interface AuditRepository {
  insert(entry: AuditEntry): Promise<void>;
  list(filters: AuditFilters): Promise<AuditRow[]>;
}

export interface TokenService {
  sign(payload: Pick<TokenPayload, 'sub' | 'perfil_id' | 'perfil'>): string;
  verify(token: string): TokenPayload;
}

export interface AppDependencies {
  users: UserRepository;
  audit: AuditRepository;
  tokens: TokenService;
}

export type AuthedRequest = Request & { auth: TokenPayload };

declare global {
  namespace Express {
    interface Request {
      auth?: TokenPayload;
    }
  }
}
