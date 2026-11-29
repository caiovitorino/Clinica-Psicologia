import type { ReactNode } from 'react'
import type { AuditLog } from '../types/audit'
import { NO_AUDIT_DETAILS_MESSAGE, selectAuditDetails } from '../utils/auditDetails'
import {
  formatAuditDateTime,
  formatAuditNullableValue,
  formatAuditUser,
} from '../utils/auditFormatters'

interface AuditTableProps {
  logs: AuditLog[]
}

function AuditField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-semibold text-ink-500">{label}</dt>
      <dd className="mt-0.5 break-words text-ink-700">{children}</dd>
    </div>
  )
}

function AuditDetails({ log }: { log: AuditLog }) {
  const details = selectAuditDetails(log)

  return (
    <details className="mt-1 text-xs">
      <summary
        aria-label={`Detalhes do registro ${log.id}`}
        className="cursor-pointer font-medium text-sage-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2"
      >
        Detalhes
      </summary>
      {details.length === 0 ? (
        <p className="mt-2 break-words text-ink-500">{NO_AUDIT_DETAILS_MESSAGE}</p>
      ) : (
        <dl className="mt-2 space-y-1">
          {details.map((detail) => (
            <div key={detail.label}>
              <dt className="font-semibold text-ink-500">{detail.label}</dt>
              <dd className="mt-0.5 break-words text-ink-700">{detail.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </details>
  )
}

export function AuditTable({ logs }: AuditTableProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Registros de auditoria</caption>
          <thead className="border-b border-line bg-table-head text-xs text-ink-500">
            <tr>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                Data/hora
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                Usuário ID
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Ação
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Entidade
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                ID da entidade
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                IP de origem
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider bg-surface">
            {logs.map((log) => (
              <tr key={log.id} className="transition-colors hover:bg-sage-50/60">
                <td className="whitespace-nowrap px-4 py-3 align-top text-ink-700">
                  <time dateTime={log.criado_em}>{formatAuditDateTime(log.criado_em)}</time>
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-ink-700">
                  {formatAuditUser(log.usuario_id)}
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="break-words text-ink-700">{log.acao}</span>
                  <AuditDetails log={log} />
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="break-words text-ink-700">
                    {formatAuditNullableValue(log.entidade)}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-ink-700">
                  {formatAuditNullableValue(log.entidade_id)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-ink-700">
                  {formatAuditNullableValue(log.ip_origem)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label="Registros de auditoria" className="space-y-3 md:hidden">
        {logs.map((log) => (
          <li key={log.id} className="rounded-xl border border-line bg-surface p-4 shadow-soft">
            <dl className="grid gap-3 text-xs sm:grid-cols-2">
              <AuditField label="Data/hora">
                <time dateTime={log.criado_em}>{formatAuditDateTime(log.criado_em)}</time>
              </AuditField>
              <AuditField label="Usuário ID">{formatAuditUser(log.usuario_id)}</AuditField>
              <AuditField label="Ação">
                <span className="break-words">{log.acao}</span>
              </AuditField>
              <AuditField label="Entidade">
                <span className="break-words">{formatAuditNullableValue(log.entidade)}</span>
              </AuditField>
              <AuditField label="ID da entidade">
                {formatAuditNullableValue(log.entidade_id)}
              </AuditField>
              <AuditField label="IP de origem">
                {formatAuditNullableValue(log.ip_origem)}
              </AuditField>
            </dl>
            <AuditDetails log={log} />
          </li>
        ))}
      </ul>
    </>
  )
}
