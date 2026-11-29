import { AlertCircle, LoaderCircle, Search, Users } from 'lucide-react'
import type { ReactNode } from 'react'

function StateContainer({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-sage-50/30 px-5 py-10 text-center">
      {children}
    </div>
  )
}

export function UserLoadingState() {
  return (
    <StateContainer>
      <div role="status" aria-live="polite">
        <LoaderCircle
          aria-hidden="true"
          className="mx-auto h-6 w-6 animate-spin text-sage-600"
        />
        <p className="mt-3 text-sm font-medium text-ink-700">Carregando usuários...</p>
      </div>
    </StateContainer>
  )
}

interface UserErrorStateProps {
  message: string
  isRetrying: boolean
  onRetry: () => void
}

export function UserErrorState({ message, isRetrying, onRetry }: UserErrorStateProps) {
  function handleRetry() {
    if (isRetrying) return
    onRetry()
  }

  return (
    <StateContainer>
      <div role="alert">
        <AlertCircle aria-hidden="true" className="mx-auto h-6 w-6 text-danger-600" />
        <p className="mt-3 text-sm font-medium text-ink-900">
          Não foi possível carregar os usuários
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
    </StateContainer>
  )
}

export function UserEmptyState() {
  return (
    <StateContainer>
      <Users aria-hidden="true" className="mx-auto h-6 w-6 text-sage-600" />
      <p className="mt-3 text-sm font-medium text-ink-900">Nenhum usuário cadastrado.</p>
      <p className="mt-1 text-sm leading-6 text-ink-500">
        Os usuários cadastrados aparecerão nesta lista.
      </p>
    </StateContainer>
  )
}

export function UserNoResultsState() {
  return (
    <StateContainer>
      <Search aria-hidden="true" className="mx-auto h-6 w-6 text-sage-600" />
      <p className="mt-3 text-sm font-medium text-ink-900">
        Nenhum usuário corresponde à busca.
      </p>
      <p className="mt-1 text-sm leading-6 text-ink-500">
        Tente outro nome, e-mail ou altere os filtros de perfil e situação.
      </p>
    </StateContainer>
  )
}
