import { z } from 'zod';

const email = z.string().trim().toLowerCase().email().max(150);
const nome = z.string().trim().min(2).max(150);
const perfilId = z.coerce.number().int().positive();
const positiveId = z.coerce.number().int().positive();
const crp = z.string().trim().min(1, 'CRP obrigatório').max(20);
const areaAtuacao = z
  .string()
  .trim()
  .min(2, 'Área de atuação deve ter ao menos 2 caracteres')
  .max(100);
const situacao = z.enum(['ativo', 'inativo', 'bloqueado']);
const patientSituacao = z.enum(['ativo', 'inativo']);
const patientEmail = z.string().trim().toLowerCase().email().max(150).optional().nullable();
const patientTelefone = z.string().trim().max(20).optional().nullable();
const contatoEmergencia = z.string().trim().max(150).optional().nullable();
const observacoesAdministrativas = z.string().trim().optional().nullable();
const dataNascimento = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use AAAA-MM-DD');
const data = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}:\d{2})?$/, 'Use AAAA-MM-DD ou AAAA-MM-DDTHH:mm:ss');

export const loginSchema = z.object({
  body: z.object({
    email,
    senha: z.string().min(1, 'Senha obrigatória'),
  }),
});

export const createUserSchema = z.object({
  body: z.object({
    nome,
    email,
    perfil_id: perfilId,
    senha: z.string().min(8, 'Senha deve ter ao menos 8 caracteres'),
  }),
});

export const createPsychologistSchema = z.object({
  body: z.object({
    usuario_id: positiveId,
    crp,
    area_atuacao: areaAtuacao,
  }),
});

export const createPatientSchema = z.object({
  body: z.object({
    nome,
    email: patientEmail,
    telefone: patientTelefone,
    data_nascimento: dataNascimento,
    contato_emergencia: contatoEmergencia,
    observacoes_administrativas: observacoesAdministrativas,
  }),
});

export const getPatientSchema = z.object({
  params: z.object({ id: positiveId }),
});

export const updatePatientSchema = z.object({
  params: z.object({ id: positiveId }),
  body: z
    .object({
      nome: nome.optional(),
      email: patientEmail,
      telefone: patientTelefone,
      data_nascimento: dataNascimento.optional(),
      contato_emergencia: contatoEmergencia,
      observacoes_administrativas: observacoesAdministrativas,
      situacao: patientSituacao.optional(),
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: 'Envie ao menos um campo para atualizar',
    }),
});

export const updateUserSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z
    .object({
      nome: nome.optional(),
      email: email.optional(),
      perfil_id: perfilId.optional(),
      situacao: situacao.optional(),
    })
    .refine((value) => Object.keys(value).length > 0, {
      message: 'Envie ao menos um campo para atualizar',
    }),
});

export const auditQuerySchema = z.object({
  query: z.object({
    usuario_id: z.coerce.number().int().positive().optional(),
    acao: z.string().trim().max(60).optional(),
    entidade: z.string().trim().max(60).optional(),
    de: data.optional(),
    ate: data.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  }),
});
