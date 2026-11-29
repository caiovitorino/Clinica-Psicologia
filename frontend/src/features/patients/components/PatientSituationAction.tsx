import { LoaderCircle, UserCheck, UserX } from 'lucide-react'
import type { Patient } from '../types/patient'

interface PatientSituationActionProps {
  patient: Pick<Patient, 'id' | 'nome' | 'situacao'>
  isPending?: boolean
  onConfirm: () => void | Promise<void>
  className?: string
}

const DEFAULT_CLASS_NAME =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-2.5 py-2 text-xs font-semibold text-ink-700 transition-colors hover:border-sage-300 hover:bg-sage-50 hover:text-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 disabled:cursor-not-allowed disabled:opacity-70'

export function PatientSituationAction({
  patient,
  isPending = false,
  onConfirm,
  className = DEFAULT_CLASS_NAME,
}: PatientSituationActionProps) {
  const isAtivo = patient.situacao === 'ativo'
  const actionLabel = isAtivo ? 'Desativar' : 'Reativar'
  const pendingLabel = isAtivo ? 'Desativando...' : 'Reativando...'
  const confirmation = isAtivo
    ? `Desativar paciente?\n\n"${patient.nome}" será marcado como inativo. Os dados serão mantidos e continuarão disponíveis para consulta. Você poderá reativá-lo depois.`
    : `Reativar paciente?\n\n"${patient.nome}" voltará a ser exibido como ativo. Nenhum dado será excluído.`

  function handleClick() {
    if (isPending) return
    if (!window.confirm(confirmation)) return
    void onConfirm()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-busy={isPending}
      className={className}
    >
      {isPending ? (
        <LoaderCircle aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin" />
      ) : isAtivo ? (
        <UserX aria-hidden="true" className="h-4 w-4 shrink-0" />
      ) : (
        <UserCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
      )}
      <span>{isPending ? pendingLabel : actionLabel}</span>
    </button>
  )
}
