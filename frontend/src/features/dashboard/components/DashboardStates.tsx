import { AlertCircle, LoaderCircle, Search } from 'lucide-react'
import type { ReactNode } from 'react'

function DashboardStateContainer({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-sage-50/30 px-5 py-10 text-center">
      {children}
    </div>
  )
}

interface DashboardLoadingStateProps {
  message?: string
}

export function DashboardLoadingState({
  message = 'Carregando indicadores...',
}: DashboardLoadingStateProps) {
  return (
    <DashboardStateContainer>
      <div role="status" aria-live="polite">
        <LoaderCircle
          aria-hidden="true"
          className="mx-auto h-6 w-6 animate-spin text-sage-600"
        />
        <p className="mt-3 text-sm font-medium text-ink-700">{message}</p>
      </div>
    </DashboardStateContainer>
  )
}

interface DashboardErrorStateProps {
  message: string
  onRetry: () => void
  isRetrying?: boolean
}

export function DashboardErrorState({
  message,
  onRetry,
  isRetrying = false,
}: DashboardErrorStateProps) {
  function handleRetry() {
    if (isRetrying) return
    onRetry()
  }

  return (
    <DashboardStateContainer>
      <div role="alert">
        <AlertCircle aria-hidden="true" className="mx-auto h-6 w-6 text-danger-600" />
        <p className="mt-3 text-sm font-medium text-ink-900">
          Não foi possível carregar os indicadores.
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-ink-500">{message}</p>
        <button
          type="button"
          onClick={handleRetry}
          disabled={isRetrying}
          aria-busy={isRetrying}
          aria-disabled={isRetrying}
          className="mt-4 inline-flex items-center justify-center rounded-xl bg-sage-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isRetrying ? 'Tentando...' : 'Tentar novamente'}
        </button>
      </div>
    </DashboardStateContainer>
  )
}

interface DashboardEmptyStateProps {
  message?: string
  description?: string
}

export function DashboardEmptyState({
  message = 'Nenhum dado disponível para os indicadores.',
  description = 'Os indicadores serão exibidos quando houver registros.',
}: DashboardEmptyStateProps) {
  return (
    <DashboardStateContainer>
      <Search aria-hidden="true" className="mx-auto h-6 w-6 text-sage-600" />
      <p className="mt-3 text-sm font-medium text-ink-900">{message}</p>
      <p className="mt-1 text-sm leading-6 text-ink-500">{description}</p>
    </DashboardStateContainer>
  )
}

interface DashboardBackgroundUpdateProps {
  message?: string
}

export function DashboardBackgroundUpdate({
  message = 'Atualizando indicadores...',
}: DashboardBackgroundUpdateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex items-center gap-2 rounded-xl border border-line bg-sage-50/60 px-4 py-2 text-xs font-medium text-ink-500"
    >
      <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin text-sage-600" />
      <span>{message}</span>
    </div>
  )
}
