import { Pencil } from 'lucide-react'
import { PROFILE_LABELS } from '../../auth/permissions'
import type { User, UserSituation } from '../types/user'
import { formatUserLastLogin } from '../utils/userFormatters'
import { UserSituationAction } from './UserSituationAction'
import { UserStatusBadge } from './UserStatusBadge'

interface UserTableProps {
  users: User[]
  canWrite?: boolean
  onEdit?: (user: User) => void
  onSituationChange?: (user: User, targetSituacao: UserSituation) => void | Promise<void>
  isSituationPending?: boolean
  isWriteBusy?: boolean
  pendingUserId?: number | null
}

const actionClassName =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-2.5 py-2 text-xs font-semibold text-ink-700 transition-colors hover:border-sage-300 hover:bg-sage-50 hover:text-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 disabled:cursor-not-allowed disabled:opacity-70 aria-disabled:cursor-not-allowed aria-disabled:opacity-70'

const situationTargets: Record<UserSituation, readonly UserSituation[]> = {
  ativo: ['inativo', 'bloqueado'],
  inativo: ['ativo'],
  bloqueado: ['ativo'],
}

export function UserTable({
  users,
  canWrite = false,
  onEdit,
  onSituationChange,
  isSituationPending = false,
  isWriteBusy = false,
  pendingUserId = null,
}: UserTableProps) {
  const hasSituationPending = isSituationPending && pendingUserId !== null

  function isPendingFor(user: User) {
    return isSituationPending && pendingUserId === user.id
  }

  function renderActions(user: User, className: string) {
    if (!canWrite) return null

    const isEditBusy = isWriteBusy || hasSituationPending

    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(user)}
            disabled={isEditBusy}
            aria-busy={isEditBusy}
            aria-label={`Editar ${user.nome}`}
            title="Editar"
            className={className}
          >
            <Pencil aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">Editar</span>
          </button>
        )}

        {situationTargets[user.situacao].map((targetSituacao) => (
          <UserSituationAction
            key={targetSituacao}
            user={user}
            targetSituacao={targetSituacao}
            isPending={isPendingFor(user)}
            isBusy={isWriteBusy && !isPendingFor(user)}
            onConfirm={() => onSituationChange?.(user, targetSituacao)}
            className={className}
          />
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Usuários cadastrados</caption>
          <thead className="border-b border-line bg-table-head text-xs text-ink-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">
                Usuário
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Perfil
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Situação
              </th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                Último acesso
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider bg-surface">
            {users.map((user) => (
              <tr key={user.id} className="transition-colors hover:bg-sage-50/60">
                <td className="px-4 py-3 align-top">
                  <p className="font-medium text-ink-900">{user.nome}</p>
                  <p className="mt-0.5 break-all text-xs text-ink-500">{user.email}</p>
                </td>
                <td className="px-4 py-3 align-top text-ink-700">
                  {PROFILE_LABELS[user.perfil]}
                </td>
                <td className="px-4 py-3 align-top">
                  <UserStatusBadge situacao={user.situacao} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-ink-700">
                  {formatUserLastLogin(user.ultimo_login)}
                </td>
                <td className="px-4 py-3 align-top text-right">
                  {renderActions(user, actionClassName)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {users.map((user) => (
          <li key={user.id} className="rounded-xl border border-line bg-surface p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-ink-900">{user.nome}</p>
                <p className="mt-1 break-all text-xs text-ink-500">{user.email}</p>
              </div>
              <UserStatusBadge situacao={user.situacao} />
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="font-semibold text-ink-500">Perfil</dt>
                <dd className="mt-0.5 text-ink-700">{PROFILE_LABELS[user.perfil]}</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink-500">Último acesso</dt>
                <dd className="mt-0.5 text-ink-700">
                  {formatUserLastLogin(user.ultimo_login)}
                </dd>
              </div>
            </dl>

            {renderActions(user, `${actionClassName} flex-1`)}
          </li>
        ))}
      </ul>
    </>
  )
}
