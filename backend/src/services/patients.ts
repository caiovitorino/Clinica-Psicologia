import { ApiError } from '../errors';
import type {
  DbExecutor,
  PatientAccess,
  PatientCreateInput,
  PatientCreateRecord,
  PatientRepository,
  PatientUpdateFields,
  PatientView,
  PsychologistRepository,
  TokenPayload,
  VinculoView,
} from '../types';
import type { AuditService } from './audit';

export interface PatientService {
  list(actor: TokenPayload): Promise<PatientView[]>;
  findById(id: number, actor: TokenPayload): Promise<PatientView>;
  create(input: PatientCreateInput, actor: TokenPayload, ip: string | null): Promise<PatientView>;
  update(
    id: number,
    fields: PatientUpdateFields,
    actor: TokenPayload,
    ip: string | null
  ): Promise<PatientView>;
  vincular(pacienteId: number, actor: TokenPayload, ip: string | null): Promise<VinculoView>;
}

function normalizeNullable(value: string | null | undefined, lower = false): string | null | undefined {
  if (value === undefined || value === null) return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return lower ? trimmed.toLowerCase() : trimmed;
}

function pick(patient: PatientView, keys: (keyof PatientUpdateFields)[]): PatientUpdateFields {
  return keys.reduce<PatientUpdateFields>((acc, key) => {
    (acc as Record<string, unknown>)[key] = patient[key];
    return acc;
  }, {});
}

function normalizeUpdateFields(fields: PatientUpdateFields): PatientUpdateFields {
  const normalized: PatientUpdateFields = { ...fields };
  if (normalized.nome !== undefined) normalized.nome = normalized.nome.trim();
  if (normalized.email !== undefined) normalized.email = normalizeNullable(normalized.email, true);
  if (normalized.telefone !== undefined) normalized.telefone = normalizeNullable(normalized.telefone);
  if (normalized.data_nascimento !== undefined) {
    normalized.data_nascimento = normalized.data_nascimento.trim();
  }
  if (normalized.contato_emergencia !== undefined) {
    normalized.contato_emergencia = normalizeNullable(normalized.contato_emergencia);
  }
  if (normalized.observacoes_administrativas !== undefined) {
    normalized.observacoes_administrativas = normalizeNullable(
      normalized.observacoes_administrativas
    );
  }
  return normalized;
}

function sameValue(anterior: unknown, proximo: unknown): boolean {
  if (anterior instanceof Date && typeof proximo === 'string') {
    return anterior.toISOString().slice(0, 10) === proximo;
  }
  return anterior === proximo;
}

function changedFields(antes: PatientView, fields: PatientUpdateFields): PatientUpdateFields {
  const alteracoes: PatientUpdateFields = {};
  for (const key of Object.keys(fields) as (keyof PatientUpdateFields)[]) {
    const value = fields[key];
    if (value === undefined) continue;
    if (!sameValue(antes[key], value)) {
      (alteracoes as Record<string, unknown>)[key] = value;
    }
  }
  return alteracoes;
}

export function createPatientService(deps: {
  patients: PatientRepository;
  psychologists: PsychologistRepository;
  audit: AuditService;
}): PatientService {
  async function accessFor(actor: TokenPayload): Promise<PatientAccess> {
    if (actor.perfil !== 'psicologo') return {};

    const psicologo = await deps.psychologists.findByUsuarioId(actor.sub);
    if (!psicologo) {
      throw new ApiError(403, 'FORBIDDEN', 'Usuário sem registro de psicólogo');
    }
    return { psicologoId: psicologo.id };
  }

  const vincularCom = async (
    patientsRepo: PatientRepository,
    pacienteId: number,
    actor: TokenPayload,
    ip: string | null,
    executor?: DbExecutor
  ): Promise<VinculoView> => {
    if (actor.perfil !== 'psicologo') {
      throw new ApiError(403, 'FORBIDDEN', 'Somente psicólogo pode vincular pacientes');
    }

    const psicologo = await deps.psychologists.findByUsuarioId(actor.sub, executor);
    if (!psicologo) {
      throw new ApiError(403, 'FORBIDDEN', 'Usuário sem registro de psicólogo');
    }

    const { vinculo, operacao } = await patientsRepo.upsertVinculo(
      psicologo.id,
      pacienteId,
      executor
    );

    if (operacao === 'criado' || operacao === 'reativado') {
      await deps.audit.registrar(
        {
          usuario_id: actor.sub,
          acao: operacao === 'criado' ? 'CRIAR_VINCULO' : 'REATIVAR_VINCULO',
          entidade: 'vinculos',
          entidade_id: vinculo.id,
          detalhes: { psicologo_id: psicologo.id, paciente_id: pacienteId },
          ip_origem: ip,
        },
        executor
      );
    }

    return vinculo;
  };

  return {
    async list(actor) {
      return deps.patients.list(await accessFor(actor));
    },

    async findById(id, actor) {
      const paciente = await deps.patients.findById(id, await accessFor(actor));
      if (!paciente) throw new ApiError(404, 'NOT_FOUND', 'Paciente não encontrado');
      return paciente;
    },

    async create(input, actor, ip) {
      const access = await accessFor(actor);
      const registro: PatientCreateRecord = {
        nome: input.nome.trim(),
        email: normalizeNullable(input.email, true) ?? null,
        telefone: normalizeNullable(input.telefone) ?? null,
        data_nascimento: input.data_nascimento.trim(),
        contato_emergencia: normalizeNullable(input.contato_emergencia) ?? null,
        observacoes_administrativas: normalizeNullable(input.observacoes_administrativas) ?? null,
        criado_por: actor.sub,
      };

      return deps.patients.withTransaction(async (txPatients, connection) => {
        const id = await txPatients.create(registro, connection);

        await deps.audit.registrar(
          {
            usuario_id: actor.sub,
            acao: 'CRIAR_PACIENTE',
            entidade: 'clientes_pacientes',
            entidade_id: id,
            detalhes: { nome: registro.nome },
            ip_origem: ip,
          },
          connection
        );

        if (actor.perfil === 'psicologo') {
          await vincularCom(txPatients, id, actor, ip, connection);
        }

        const created = await txPatients.findById(id, access, connection);
        if (!created) throw new ApiError(500, 'INTERNAL_ERROR', 'Paciente criado não encontrado');
        return created;
      });
    },

    async update(id, fields, actor, ip) {
      const access = await accessFor(actor);
      const normalized = normalizeUpdateFields(fields);

      return deps.patients.withTransaction(async (txPatients, connection) => {
        const antes = await txPatients.findById(id, access, connection);
        if (!antes) throw new ApiError(404, 'NOT_FOUND', 'Paciente não encontrado');

        const alteracoes = changedFields(antes, normalized);
        if (Object.keys(alteracoes).length === 0) return antes;

        await txPatients.update(id, alteracoes, access, connection);

        const keys = Object.keys(alteracoes) as (keyof PatientUpdateFields)[];
        const inativando = alteracoes.situacao === 'inativo' && antes.situacao !== 'inativo';
        await deps.audit.registrar(
          {
            usuario_id: actor.sub,
            acao: inativando ? 'INATIVAR_PACIENTE' : 'ATUALIZAR_PACIENTE',
            entidade: 'clientes_pacientes',
            entidade_id: id,
            detalhes: { campos: keys, antes: pick(antes, keys), depois: alteracoes },
            ip_origem: ip,
          },
          connection
        );

        const atualizado = await txPatients.findById(id, access, connection);
        if (!atualizado) {
          throw new ApiError(500, 'INTERNAL_ERROR', 'Paciente não encontrado após atualização');
        }
        return atualizado;
      });
    },

    vincular: (pacienteId, actor, ip) => vincularCom(deps.patients, pacienteId, actor, ip),
  };
}
