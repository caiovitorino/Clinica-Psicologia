import { AlertCircle, ClipboardList, LoaderCircle } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { AuditFilterForm } from '../components/AuditFilterForm'
import { AuditTable } from '../components/AuditTable'
import { useAuditLogs } from '../hooks/useAuditLogs'
import type { AuditFilters } from '../types/audit'

const PAGE_LIMIT = 20
const INITIAL_FILTERS: AuditFilters = { limit: PAGE_LIMIT, offset: 0 }

function StateContainer({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-sage-50/30 px-5 py-10 text-center">
      {children}
    </div>
  )
}

function AuditLoadingState() {
  return (
    <StateContainer>
      <div role="status" aria-live="polite">
        <LoaderCircle
          aria-hidden="true"
          className="mx-auto h-6 w-6 animate-spin text-sage-600"
        />
        <p className="mt-3 text-sm font-medium text-ink-700">
          Carregando registros de auditoria...
        </p>
      </div>
    </StateContainer>
  )
}

interface AuditErrorStateProps {
  isRetrying: boolean
  onRetry: () => void
}

function AuditErrorState({ isRetrying, onRetry }: AuditErrorStateProps) {
  return (
    <StateContainer>
      <div role="alert">
        <AlertCircle aria-hidden="true" className="mx-auto h-6 w-6 text-danger-600" />
        <p className="mt-3 text-sm font-medium text-ink-900">
          Não foi possível carregar os registros de auditoria.
        </p>
        <p className="mt-1 text-sm leading-6 text-ink-500">Tente novamente em instantes.</p>
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          aria-busy={isRetrying}
          className="mt-4 inline-flex items-center justify-center rounded-xl bg-sage-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isRetrying ? 'Tentando...' : 'Tentar novamente'}
        </button>
      </div>
    </StateContainer>
  )
}

function AuditEmptyState() {
  return (
    <StateContainer>
      <ClipboardList aria-hidden="true" className="mx-auto h-6 w-6 text-sage-600" />
      <p className="mt-3 text-sm font-medium text-ink-900">
        Nenhum registro de auditoria encontrado.
      </p>
    </StateContainer>
  )
}

interface AuditPaginationProps {
  page: number
  canGoPrevious: boolean
  canGoNext: boolean
  isFetching: boolean
  onPrevious: () => void
  onNext: () => void
}

function AuditPagination({
  page,
  canGoPrevious,
  canGoNext,
  isFetching,
  onPrevious,
  onNext,
}: AuditPaginationProps) {
  const buttonClassName =
    'inline-flex items-center justify-center rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-700 transition-colors hover:bg-sage-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70'

  return (
    <nav
      aria-label="Paginação de auditoria"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"
    >
      <p aria-live="polite" aria-atomic="true" className="text-sm font-medium text-ink-700">
        Página {page}
      </p>
      {isFetching && (
        <p role="status" aria-live="polite" className="text-sm text-ink-500">
          Atualizando registros de auditoria...
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={!canGoPrevious || isFetching}
          aria-label="Anterior"
          aria-busy={isFetching}
          className={buttonClassName}
        >
          Anterior
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canGoNext || isFetching}
          aria-label="Próxima"
          aria-busy={isFetching}
          className={buttonClassName}
        >
          Próxima
        </button>
      </div>
    </nav>
  )
}

export function AuditPage() {
  const [filters, setFilters] = useState<AuditFilters>(INITIAL_FILTERS)
  const { data, isPending, isError, isFetching, refetch } = useAuditLogs(filters)

  const offset = filters.offset ?? 0
  const logs = data ?? []
  const currentPage = Math.floor(offset / PAGE_LIMIT) + 1
  const canGoPrevious = offset > 0
  // Heurística aprovada na B4.6: 20 registros indicam possível próxima página.
  // O contrato não retorna total, portanto isso não confirma que ela existe.
  const canGoNext = logs.length === PAGE_LIMIT

  function handleApply(appliedFilters: AuditFilters) {
    setFilters({ ...appliedFilters, limit: PAGE_LIMIT, offset: 0 })
  }

  function handleClear() {
    setFilters(INITIAL_FILTERS)
  }

  function handlePrevious() {
    setFilters((current) => ({
      ...current,
      offset: Math.max(0, (current.offset ?? 0) - PAGE_LIMIT),
    }))
  }

  function handleNext() {
    setFilters((current) => ({
      ...current,
      offset: (current.offset ?? 0) + PAGE_LIMIT,
    }))
  }

  let content: ReactNode

  // Com dados já disponíveis, uma atualização em segundo plano não remove a tabela.
  if (isPending && !data) {
    content = <AuditLoadingState />
  } else if (isError) {
    content = <AuditErrorState isRetrying={isFetching} onRetry={() => void refetch()} />
  } else if (!data || data.length === 0) {
    content = <AuditEmptyState />
  } else {
    content = (
      <>
        <AuditTable logs={data} />
        <AuditPagination
          page={currentPage}
          canGoPrevious={canGoPrevious}
          canGoNext={canGoNext}
          isFetching={isFetching}
          onPrevious={handlePrevious}
          onNext={handleNext}
        />
      </>
    )
  }

  return (
    <section className="rounded-card border border-line bg-surface shadow-soft">
      <div className="border-b border-line p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-ink-900">Auditoria</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500">
          Histórico das ações realizadas no sistema.
        </p>
      </div>

      <AuditFilterForm onApply={handleApply} onClear={handleClear} />

      <div className="p-5 sm:p-6">{content}</div>
    </section>
  )
}
