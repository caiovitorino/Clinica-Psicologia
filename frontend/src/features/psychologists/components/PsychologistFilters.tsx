import { Search } from 'lucide-react'
import { useId } from 'react'

interface PsychologistFiltersProps {
  search: string
  resultCount: number | null
  onSearchChange: (value: string) => void
}

export function PsychologistFilters({
  search,
  resultCount,
  onSearchChange,
}: PsychologistFiltersProps) {
  const searchId = useId()
  const countId = useId()

  return (
    <div className="border-b border-line bg-sage-50/40 px-5 py-4 sm:px-6">
      <label htmlFor={searchId} className="mb-1.5 block text-xs font-semibold text-ink-700">
        Buscar psicólogos
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
        />
        <input
          id={searchId}
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Nome, e-mail, CRP ou área de atuação"
          aria-describedby={resultCount !== null ? countId : undefined}
          className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-500/70 focus:border-sage-400 focus:outline-none focus:ring-2 focus:ring-sage-200"
        />
      </div>

      {resultCount !== null && (
        <p id={countId} aria-live="polite" className="mt-3 text-xs text-ink-500">
          {resultCount === 1
            ? '1 psicólogo encontrado'
            : `${resultCount} psicólogos encontrados`}
        </p>
      )}
    </div>
  )
}
