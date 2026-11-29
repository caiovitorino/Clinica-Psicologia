import type { Request } from 'express';

export const PERFIS = ['administrador', 'psicologo', 'atendente'] as const;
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

export interface PsychologistUserView {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  situacao: Situacao;
}

export interface PsychologistView {
  id: number;
  usuario_id: number;
  crp: string;
  area_atuacao: string;
  telefone: string | null;
  minibio: string | null;
  criado_em: Date;
  atualizado_em: Date;
  usuario: PsychologistUserView;
}

export interface PsychologistCreateInput {
  usuario_id: number;
  crp: string;
  area_atuacao: string;
}

export type PatientSituacao = 'ativo' | 'inativo';

export interface PatientView {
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

export interface PatientCreateInput {
  nome: string;
  email?: string | null;
  telefone?: string | null;
  data_nascimento: string;
  contato_emergencia?: string | null;
  observacoes_administrativas?: string | null;
}

export interface PatientCreateRecord {
  nome: string;
  email: string | null;
  telefone: string | null;
  data_nascimento: string;
  contato_emergencia: string | null;
  observacoes_administrativas: string | null;
  criado_por: number;
}

export interface PatientUpdateFields {
  nome?: string;
  email?: string | null;
  telefone?: string | null;
  data_nascimento?: string;
  contato_emergencia?: string | null;
  observacoes_administrativas?: string | null;
  situacao?: PatientSituacao;
}

export interface PatientAccess {
  psicologoId?: number;
}

export interface VinculoView {
  id: number;
  psicologo_id: number;
  paciente_id: number;
  ativo: boolean;
  data_inicio: Date;
  data_fim: Date | null;
  criado_em: Date;
}

export type VinculoOperacao = 'criado' | 'reativado' | 'inalterado';

export interface VinculoUpsertResult {
  vinculo: VinculoView;
  operacao: VinculoOperacao;
}

export interface DbExecutor {
  execute(sql: string, values?: unknown[]): Promise<[unknown, unknown]>;
  query(sql: string, values?: unknown[]): Promise<[unknown, unknown]>;
}

export interface DbTransaction extends DbExecutor {
  beginTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  release(): void;
}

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

export interface ProfileView {
  id: number;
  nome: Perfil;
  descricao: string | null;
}

export interface ProfileRecord {
  id: number;
  nome: string;
  descricao: string | null;
}

export interface ProfileRepository {
  list(): Promise<ProfileRecord[]>;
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
  insert(entry: AuditEntry, executor?: DbExecutor): Promise<void>;
  list(filters: AuditFilters): Promise<AuditRow[]>;
}

export interface PsychologistRepository {
  list(): Promise<PsychologistView[]>;
  findById(id: number): Promise<PsychologistView | null>;
  findByUsuarioId(usuarioId: number, executor?: DbExecutor): Promise<PsychologistView | null>;
  findByCrp(crp: string): Promise<PsychologistView | null>;
  create(input: PsychologistCreateInput): Promise<number>;
}

export interface PatientRepository {
  list(access?: PatientAccess, executor?: DbExecutor): Promise<PatientView[]>;
  findById(id: number, access?: PatientAccess, executor?: DbExecutor): Promise<PatientView | null>;
  create(input: PatientCreateRecord, executor?: DbExecutor): Promise<number>;
  update(
    id: number,
    fields: PatientUpdateFields,
    access?: PatientAccess,
    executor?: DbExecutor
  ): Promise<number>;
  findVinculo(
    psicologoId: number,
    pacienteId: number,
    executor?: DbExecutor
  ): Promise<VinculoView | null>;
  createVinculo(psicologoId: number, pacienteId: number, executor?: DbExecutor): Promise<number>;
  reativarVinculo(id: number, executor?: DbExecutor): Promise<void>;
  upsertVinculo(
    psicologoId: number,
    pacienteId: number,
    executor?: DbExecutor
  ): Promise<VinculoUpsertResult>;
  withTransaction<T>(
    fn: (repo: PatientRepository, connection: DbTransaction) => Promise<T>
  ): Promise<T>;
}

export interface TokenService {
  sign(payload: Pick<TokenPayload, 'sub' | 'perfil_id' | 'perfil'>): string;
  verify(token: string): TokenPayload;
}

export interface AppDependencies {
  users: UserRepository;
  audit: AuditRepository;
  psychologists: PsychologistRepository;
  patients: PatientRepository;
  tokens: TokenService;
  profiles: ProfileRepository;
}

export type AuthedRequest = Request & { auth: TokenPayload };

declare global {
  namespace Express {
    interface Request {
      auth?: TokenPayload;
    }
  }
}
