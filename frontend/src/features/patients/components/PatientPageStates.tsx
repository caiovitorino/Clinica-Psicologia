import { AlertCircle, LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'

interface PatientPageShellProps {
  title: string
  description: string
  children: ReactNode
}

export function PatientPageShell({ title, description, children }: PatientPageShellProps) {
  return (
    <section className="rounded-card border border-line bg-surface shadow-soft">
      <div className="border-b border-line p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-ink-900">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500">{description}</p>
      </div>

      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

function StateContainer({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-sage-50/30 px-5 py-10 text-center">
      {children}
    </div>
  )
}

export function PatientLoadingState() {
  return (
    <StateContainer>
      <div role="status" aria-live="polite">
        <LoaderCircle aria-hidden="true" className="mx-auto h-6 w-6 animate-spin text-sage-600" />
        <p className="mt-3 text-sm font-medium text-ink-700">Carregando paciente...</p>
      </div>
    </StateContainer>
  )
}

interface PatientErrorStateProps {
  message: string
  onRetry?: () => void
  isRetrying?: boolean
}

export function PatientErrorState({ message, onRetry, isRetrying = false }: PatientErrorStateProps) {
  return (
    <StateContainer>
      <div role="alert">
        <AlertCircle aria-hidden="true" className="mx-auto h-6 w-6 text-danger-600" />
        <p className="mt-3 text-sm font-medium text-ink-900">
          Não foi possível carregar o paciente
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-ink-500">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            aria-busy={isRetrying}
            className="mt-4 inline-flex items-center justify-center rounded-xl bg-sage-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isRetrying ? 'Tentando...' : 'Tentar novamente'}
          </button>
        )}
      </div>
    </StateContainer>
  )
}
