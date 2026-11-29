import { z } from 'zod'
import type { AuditFilters } from '../types/audit'

/**
 * Aceita os formatos do backend e o valor de `datetime-local` usado pela UI
 * futura. A saída sempre segue o contrato do backend (com segundos), sem
 * conversão de fuso horário e sem transformar a data final em fim do dia.
 */
const AUDIT_DATE_INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$/
const AUDIT_DATETIME_WITHOUT_SECONDS_PATTERN = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}$/

const auditDateSchema = z
  .string()
  .regex(AUDIT_DATE_INPUT_PATTERN, 'Use AAAA-MM-DD ou AAAA-MM-DDTHH:mm:ss')
  .transform((value) =>
    AUDIT_DATETIME_WITHOUT_SECONDS_PATTERN.test(value) ? `${value}:00` : value,
  )

const auditIsoDateTimeSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/,
    'Data ISO inválida',
  )

const auditDetailsSchema = z.record(z.string(), z.json())

export const auditSchema = z.strictObject({
  id: z.number().int().positive(),
  usuario_id: z.number().int().positive().nullable(),
  acao: z.string(),
  entidade: z.string().nullable(),
  entidade_id: z.number().int().positive().nullable(),
  detalhes: auditDetailsSchema,
  ip_origem: z.string().nullable(),
  criado_em: auditIsoDateTimeSchema,
})

export const auditListSchema = z.array(auditSchema)

export const auditFiltersSchema = z
  .object({
    usuario_id: z.number().int().positive().optional(),
    acao: z.string().trim().max(60).optional(),
    entidade: z.string().trim().max(60).optional(),
    de: auditDateSchema.optional(),
    ate: auditDateSchema.optional(),
    limit: z.number().int().min(1).max(100).optional(),
    offset: z.number().int().min(0).optional(),
  })
  .strict()
  .transform((filters): AuditFilters => {
    const normalized: AuditFilters = {}

    if (filters.usuario_id !== undefined) normalized.usuario_id = filters.usuario_id
    if (filters.acao) normalized.acao = filters.acao
    if (filters.entidade) normalized.entidade = filters.entidade
    if (filters.de !== undefined) normalized.de = filters.de
    if (filters.ate !== undefined) normalized.ate = filters.ate
    if (filters.limit !== undefined) normalized.limit = filters.limit
    if (filters.offset !== undefined) normalized.offset = filters.offset

    return normalized
  })
