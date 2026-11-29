import { LoaderCircle, UserCheck, UserX } from 'lucide-react'
import type { User, UserSituation } from '../types/user'
import { USER_SITUATION_LABELS } from '../utils/userFormatters'

interface UserSituationActionProps {
  user: Pick<User, 'id' | 'nome' | 'situacao'>
  targetSituacao: UserSituation
  isPending?: boolean
  isBusy?: boolean
  onConfirm: () => void | Promise<void>
  className?: string
}

const ACTION_LABELS: Record<UserSituation, string> = {
  ativo: 'Reativar',
  inativo: 'Inativar',
  bloqueado: 'Bloquear',
}

const PENDING_LABELS: Record<UserSituation, string> = {
  ativo: 'Reativando...',
  inativo: 'Inativando...',
  bloqueado: 'Bloqueando...',
}

const DEFAULT_CLASS_NAME =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-2.5 py-2 text-xs font-semibold text-ink-700 transition-colors hover:border-sage-300 hover:bg-sage-50 hover:text-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 disabled:cursor-not-allowed disabled:opacity-70 aria-disabled:cursor-not-allowed aria-disabled:opacity-70'

export function UserSituationAction({
  user,
  targetSituacao,
  isPending = false,
  isBusy = false,
  onConfirm,
  className = DEFAULT_CLASS_NAME,
}: UserSituationActionProps) {
  if (targetSituacao === user.situacao) return null

  const actionLabel = ACTION_LABELS[targetSituacao]
  const pendingLabel = PENDING_LABELS[targetSituacao]
  const targetLabel = USER_SITUATION_LABELS[targetSituacao]
  const confirmation =
    `Alterar situação de "${user.nome}"?\n\n` +
    `O usuário será marcado como ${targetLabel.toLowerCase()}. ` +
    'Essa alteração passa a valer no próximo login.'

  function handleClick() {
    if (isPending || targetSituacao === user.situacao) return
    if (!window.confirm(confirmation)) return
    void onConfirm()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-busy={isPending || isBusy}
      aria-disabled={isPending || isBusy}
      aria-label={`${actionLabel} ${user.nome}`}
      className={className}
    >
      {isPending ? (
        <LoaderCircle aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin" />
      ) : targetSituacao === 'ativo' ? (
        <UserCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
      ) : (
        <UserX aria-hidden="true" className="h-4 w-4 shrink-0" />
      )}
      <span>{isPending ? pendingLabel : actionLabel}</span>
    </button>
  )
}
