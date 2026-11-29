import { ApiError } from '../errors';
import { normalizeEmail, toSafeUser } from '../utils';
import type { SafeUser, TokenPayload, UserRepository, UserUpdateFields } from '../types';
import type { AuditService } from './audit';
import { hashPassword } from './password';

export interface UserService {
  list(): Promise<SafeUser[]>;
  create(
    input: { nome: string; email: string; perfil_id: number; senha: string },
    actor: TokenPayload,
    ip: string | null
  ): Promise<SafeUser>;
  update(id: number, fields: UserUpdateFields, actor: TokenPayload, ip: string | null): Promise<SafeUser>;
}

export function createUserService(deps: { users: UserRepository; audit: AuditService }): UserService {
  return {
    async list() {
      return (await deps.users.list()).map(toSafeUser);
    },

    async create(input, actor, ip) {
      const senha_hash = await hashPassword(input.senha);
      const email = normalizeEmail(input.email);
      const id = await deps.users.create({
        nome: input.nome.trim(),
        email,
        perfil_id: input.perfil_id,
        senha_hash,
      });

      await deps.audit.registrar({
        usuario_id: actor.sub,
        acao: 'CRIAR_USUARIO',
        entidade: 'usuarios',
        entidade_id: id,
        detalhes: { perfil_id: input.perfil_id },
        ip_origem: ip,
      });

      const created = await deps.users.findById(id);
      if (!created) throw new ApiError(500, 'INTERNAL_ERROR', 'Usuário criado não encontrado');
      return toSafeUser(created);
    },

    async update(id, fields, actor, ip) {
      const antes = await deps.users.findById(id);
      if (!antes) throw new ApiError(404, 'NOT_FOUND', 'Usuário não encontrado');

      const normalized: UserUpdateFields = { ...fields };
      if (normalized.email) normalized.email = normalizeEmail(normalized.email);
      if (normalized.nome) normalized.nome = normalized.nome.trim();

      const afetados = await deps.users.update(id, normalized);
      if (afetados === 0) throw new ApiError(404, 'NOT_FOUND', 'Usuário não encontrado');

      const keys = Object.keys(normalized) as (keyof UserUpdateFields)[];
      await deps.audit.registrar({
        usuario_id: actor.sub,
        acao: 'ATUALIZAR_USUARIO',
        entidade: 'usuarios',
        entidade_id: id,
        detalhes: { campos: keys, antes: pick(antes, keys), depois: normalized },
        ip_origem: ip,
      });

      const atualizado = await deps.users.findById(id);
      if (!atualizado) throw new ApiError(500, 'INTERNAL_ERROR', 'Usuário não encontrado após atualização');
      return toSafeUser(atualizado);
    },
  };
}

function pick(user: SafeUser, keys: (keyof UserUpdateFields)[]): UserUpdateFields {
  return keys.reduce<UserUpdateFields>((acc, key) => {
    (acc as Record<string, unknown>)[key] = user[key];
    return acc;
  }, {});
}
