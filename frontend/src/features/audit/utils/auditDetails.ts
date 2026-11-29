import type { AuditJsonValue, AuditLog } from '../types/audit'

export const NO_AUDIT_DETAILS_MESSAGE = 'Sem detalhes consultáveis'

export interface AuditDetailEntry {
  label: string
  value: string
}

type DetailValidator = (value: AuditJsonValue) => string | null

interface DetailRule {
  key: string
  label: string
  validate: DetailValidator
}

const validateSuccessResult: DetailValidator = (value) =>
  typeof value === 'string' && value === 'sucesso' ? value : null

const validatePositiveSafeInteger: DetailValidator = (value) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? String(value) : null

/**
 * Allowlist default-deny: a chave é a combinação exata de ação e entidade.
 * A ordem dos campos é a ordem desta tabela, nunca a ordem do JSON recebido.
 */
const ALLOWED_DETAILS: Readonly<Record<string, readonly DetailRule[]>> = {
  'LOGIN\u0000usuarios': [
    { key: 'resultado', label: 'Resultado', validate: validateSuccessResult },
  ],
  'LOGOUT\u0000usuarios': [
    { key: 'resultado', label: 'Resultado', validate: validateSuccessResult },
  ],
  'CRIAR_USUARIO\u0000usuarios': [
    { key: 'perfil_id', label: 'ID do perfil', validate: validatePositiveSafeInteger },
  ],
  'CRIAR_PSICOLOGO\u0000psicologos': [
    {
      key: 'usuario_id',
      label: 'ID da conta do psicólogo',
      validate: validatePositiveSafeInteger,
    },
  ],
}

function pairKey(action: string, entity: string | null): string {
  return `${action}\u0000${entity ?? ''}`
}

/**
 * Projeta somente os detalhes explicitamente autorizados para o par ação/entidade.
 * Não modifica o registro original, não serializa objetos e não percorre arrays.
 */
export function selectAuditDetails(log: AuditLog): AuditDetailEntry[] {
  if (typeof log.detalhes !== 'object' || log.detalhes === null) return []

  const key = pairKey(log.acao, log.entidade)
  const rules = Object.prototype.hasOwnProperty.call(ALLOWED_DETAILS, key)
    ? ALLOWED_DETAILS[key]
    : undefined

  if (!rules) return []

  const entries: AuditDetailEntry[] = []
  for (const rule of rules) {
    if (!Object.prototype.hasOwnProperty.call(log.detalhes, rule.key)) continue

    const value = rule.validate(log.detalhes[rule.key])
    if (value !== null) entries.push({ label: rule.label, value })
  }

  return entries
}
