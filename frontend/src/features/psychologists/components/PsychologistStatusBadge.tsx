import type { Situacao } from '../../auth/types/auth'
import { PSYCHOLOGIST_SITUATION_LABELS } from '../utils/psychologistFormatters'

interface PsychologistStatusBadgeProps {
  situacao: Situacao
}

const TONES: Record<Situacao, string> = {
  ativo: 'bg-success-50 text-ink-700 ring-success-600/20',
  inativo: 'bg-warning-50 text-ink-700 ring-warning-600/20',
  bloqueado: 'bg-danger-50 text-ink-700 ring-danger-600/20',
}

export function PsychologistStatusBadge({ situacao }: PsychologistStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${TONES[situacao]}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {PSYCHOLOGIST_SITUATION_LABELS[situacao]}
    </span>
  )
}
