import type { PatientSituacao } from '../types/patient'

interface PatientStatusBadgeProps {
  situacao: PatientSituacao
}

export function PatientStatusBadge({ situacao }: PatientStatusBadgeProps) {
  const isAtivo = situacao === 'ativo'
  const tone = isAtivo
    ? 'bg-success-50 text-ink-700 ring-success-600/20'
    : 'bg-warning-50 text-ink-700 ring-warning-600/20'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tone}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {isAtivo ? 'Ativo' : 'Inativo'}
    </span>
  )
}
