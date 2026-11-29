import { Search } from 'lucide-react'
import { useId, type ChangeEvent } from 'react'
import {
  PATIENT_SITUATION_FILTERS,
  type PatientSituationFilter,
} from '../utils/patientFilters'

interface PatientFiltersProps {
  search: string
  situation: PatientSituationFilter
  resultCount: number | null
  onSearchChange: (value: string) => void
  onSituationChange: (value: PatientSituationFilter) => void
}

export function PatientFilters({
  search,
  situation,
  resultCount,
  onSearchChange,
  onSituationChange,
}: PatientFiltersProps) {
  const searchId = useId()
  const situationId = useId()
  const countId = useId()

  function handleSituationChange(event: ChangeEvent<HTMLSelectElement>) {
    onSituationChange(event.target.value as PatientSituationFilter)
  }

  return (
    <div className="border-b border-line bg-sage-50/40 px-5 py-4 sm:px-6">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem] md:items-end">
        <div>
          <label htmlFor={searchId} className="mb-1.5 block text-xs font-semibold text-ink-700">
            Buscar pacientes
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
              placeholder="Nome, e-mail ou telefone"
              aria-describedby={resultCount !== null ? countId : undefined}
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-500/70 focus:border-sage-400 focus:outline-none focus:ring-2 focus:ring-sage-200"
            />
          </div>
        </div>

        <div>
          <label htmlFor={situationId} className="mb-1.5 block text-xs font-semibold text-ink-700">
            Situação
          </label>
          <select
            id={situationId}
            value={situation}
            onChange={handleSituationChange}
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink-900 focus:border-sage-400 focus:outline-none focus:ring-2 focus:ring-sage-200"
          >
            {PATIENT_SITUATION_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {resultCount !== null && (
        <p id={countId} aria-live="polite" className="mt-3 text-xs text-ink-500">
          {resultCount === 1 ? '1 paciente encontrado' : `${resultCount} pacientes encontrados`}
        </p>
      )}
    </div>
  )
}
