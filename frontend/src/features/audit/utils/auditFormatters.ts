export const AUDIT_EMPTY_VALUE = '—'
export const AUDIT_UNIDENTIFIED_USER = 'Sistema / não identificado'

/**
 * Formata o ISO recebido no formato `dd/MM/yyyy HH:mm`, preservando o relógio
 * UTC registrado. Não converte para o fuso horário do navegador.
 */
export function formatAuditDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  const hours = String(date.getUTCHours()).padStart(2, '0')
  const minutes = String(date.getUTCMinutes()).padStart(2, '0')

  return `${day}/${month}/${year} ${hours}:${minutes}`
}

export function formatAuditUser(value: number | null): string {
  return value === null ? AUDIT_UNIDENTIFIED_USER : String(value)
}

export function formatAuditNullableValue(value: string | number | null): string {
  return value === null ? AUDIT_EMPTY_VALUE : String(value)
}
