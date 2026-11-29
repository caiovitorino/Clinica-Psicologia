import { ApiError } from '../errors';
import type {
  PsychologistCreateInput,
  PsychologistRepository,
  PsychologistView,
  TokenPayload,
  UserRepository,
} from '../types';
import type { AuditService } from './audit';

const PSICOLOGO_PERFIL_ID = 2;

export interface PsychologistService {
  list(): Promise<PsychologistView[]>;
  create(
    input: PsychologistCreateInput,
    actor: TokenPayload,
    ip: string | null
  ): Promise<PsychologistView>;
}

export function createPsychologistService(deps: {
  users: UserRepository;
  psychologists: PsychologistRepository;
  audit: AuditService;
}): PsychologistService {
  return {
    async list() {
      return deps.psychologists.list();
    },

    async create(input, actor, ip) {
      const usuario = await deps.users.findById(input.usuario_id);
      if (!usuario) {
        throw new ApiError(404, 'NOT_FOUND', 'Usuário informado não encontrado');
      }

      if (usuario.perfil_id !== PSICOLOGO_PERFIL_ID || usuario.perfil !== 'psicologo') {
        throw new ApiError(422, 'INVALID_DATA', 'Usuário informado não possui perfil de psicólogo');
      }

      const jaCadastrado = await deps.psychologists.findByUsuarioId(input.usuario_id);
      if (jaCadastrado) {
        throw new ApiError(409, 'CONFLICT', 'Usuário já cadastrado como psicólogo');
      }

      const crpDuplicado = await deps.psychologists.findByCrp(input.crp);
      if (crpDuplicado) {
        throw new ApiError(409, 'CONFLICT', 'CRP já cadastrado');
      }

      const id = await deps.psychologists.create({
        usuario_id: input.usuario_id,
        crp: input.crp,
        area_atuacao: input.area_atuacao,
      });

      await deps.audit.registrar({
        usuario_id: actor.sub,
        acao: 'CRIAR_PSICOLOGO',
        entidade: 'psicologos',
        entidade_id: id,
        detalhes: { usuario_id: input.usuario_id, crp: input.crp },
        ip_origem: ip,
      });

      const created = await deps.psychologists.findById(id);
      if (!created) {
        throw new ApiError(500, 'INTERNAL_ERROR', 'Psicólogo criado não encontrado');
      }
      return created;
    },
  };
}
