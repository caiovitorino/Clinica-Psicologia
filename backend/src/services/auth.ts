import { ApiError } from '../errors';
import { normalizeEmail, toSafeUser } from '../utils';
import type { AuditEntry, TokenPayload, TokenService, UserRepository } from '../types';
import type { AuditService } from './audit';
import { comparePassword } from './password';

export interface AuthResult {
  token: string;
  tipo: 'Bearer';
  usuario: ReturnType<typeof toSafeUser>;
}

export interface AuthService {
  login(email: string, senha: string, ip: string | null): Promise<AuthResult>;
  logout(auth: TokenPayload, ip: string | null): Promise<void>;
}

export function createAuthService(deps: {
  users: UserRepository;
  audit: AuditService;
  tokens: TokenService;
}): AuthService {
  return {
    async login(email, senha, ip) {
      const user = await deps.users.findByEmail(normalizeEmail(email));

      if (!user || !(await comparePassword(senha, user.senha_hash))) {
        const entry: AuditEntry = {
          usuario_id: user?.id ?? null,
          acao: 'LOGIN_FALHOU',
          entidade: 'usuarios',
          entidade_id: user?.id ?? null,
          detalhes: { motivo: user ? 'credenciais_invalidas' : 'usuario_inexistente' },
          ip_origem: ip,
        };
        await deps.audit.registrar(entry);
        throw new ApiError(401, 'INVALID_CREDENTIALS', 'Credenciais inválidas');
      }

      if (user.situacao !== 'ativo') {
        await deps.audit.registrar({
          usuario_id: user.id,
          acao: 'LOGIN_FALHOU',
          entidade: 'usuarios',
          entidade_id: user.id,
          detalhes: { motivo: `situacao_${user.situacao}` },
          ip_origem: ip,
        });
        throw new ApiError(403, 'ACCESS_DENIED', 'Acesso não permitido');
      }

      await deps.users.updateUltimoLogin(user.id);

      const token = deps.tokens.sign({
        sub: user.id,
        perfil_id: user.perfil_id,
        perfil: user.perfil,
      });

      await deps.audit.registrar({
        usuario_id: user.id,
        acao: 'LOGIN',
        entidade: 'usuarios',
        entidade_id: user.id,
        detalhes: { resultado: 'sucesso' },
        ip_origem: ip,
      });

      return { token, tipo: 'Bearer', usuario: toSafeUser(user) };
    },

    async logout(auth, ip) {
      await deps.audit.registrar({
        usuario_id: auth.sub,
        acao: 'LOGOUT',
        entidade: 'usuarios',
        entidade_id: auth.sub,
        detalhes: { resultado: 'sucesso' },
        ip_origem: ip,
      });
    },
  };
}
