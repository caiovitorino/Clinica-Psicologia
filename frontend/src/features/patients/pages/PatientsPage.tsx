import { Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PatientFilters } from '../components/PatientFilters'
import {
  PatientEmptyState,
  PatientErrorState,
  PatientLoadingState,
  PatientNoResultsState,
} from '../components/PatientListStates'
import { PatientTable } from '../components/PatientTable'
import { useUpdatePatientSituation } from '../hooks/usePatientMutations'
import { usePatients } from '../hooks/usePatients'
import type { Patient } from '../types/patient'
import { friendlyPatientSituationError } from '../utils/patientFormErrors'
import { friendlyPatientsError } from '../utils/patientErrors'
import { filterPatients, type PatientSituationFilter } from '../utils/patientFilters'

export function PatientsPage() {
  const [search, setSearch] = useState('')
  const [situation, setSituation] = useState<PatientSituationFilter>('todos')
  const location = useLocation()
  const navigate = useNavigate()
  const routeNotice = (location.state as { patientNotice?: unknown } | null)?.patientNotice
  const [notice, setNotice] = useState<string | null>(
    typeof routeNotice === 'string' ? routeNotice : null,
  )
  const [situationError, setSituationError] = useState<string | null>(null)
  const [pendingPatientId, setPendingPatientId] = useState<number | null>(null)
  const situationRequestRef = useRef(false)
  const { data, isPending, isFetching, isError, error, refetch } = usePatients()
  const situationMutation = useUpdatePatientSituation()

  async function handleSituationChange(patient: Patient) {
    if (situationRequestRef.current || situationMutation.isPending) return

    situationRequestRef.current = true
    setSituationError(null)
    setPendingPatientId(patient.id)
    const nextSituacao = patient.situacao === 'ativo' ? 'inativo' : 'ativo'

    try {
      await situationMutation.mutateAsync({ id: patient.id, situacao: nextSituacao })
      setNotice(
        nextSituacao === 'inativo'
          ? 'Paciente desativado com sucesso.'
          : 'Paciente reativado com sucesso.',
      )
    } catch (mutationError) {
      const message = friendlyPatientSituationError(mutationError)
      if (message) setSituationError(message)
    } finally {
      setPendingPatientId(null)
      situationRequestRef.current = false
    }
  }

  useEffect(() => {
    if (typeof routeNotice !== 'string') return

    setNotice(routeNotice)
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
  }, [routeNotice, location.pathname, location.search, navigate])

  const patients = data ?? []
  const filteredPatients = useMemo(
    () => filterPatients(patients, search, situation),
    [patients, search, situation],
  )

  let content: ReactNode

  if (isPending) {
    content = <PatientLoadingState />
  } else if (isError) {
    content = (
      <PatientErrorState
        message={friendlyPatientsError(error)}
        isRetrying={isFetching}
        onRetry={() => {
          if (!isFetching) void refetch()
        }}
      />
    )
  } else if (patients.length === 0) {
    content = <PatientEmptyState />
  } else if (filteredPatients.length === 0) {
    content = <PatientNoResultsState />
  } else {
    content = (
      <PatientTable
        patients={filteredPatients}
        onSituationChange={handleSituationChange}
        isSituationPending={situationMutation.isPending}
        pendingPatientId={pendingPatientId}
      />
    )
  }

  return (
    <section className="rounded-card border border-line bg-surface shadow-soft">
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="mx-5 mt-5 rounded-xl border border-success-600/25 bg-success-50 px-4 py-3 text-sm text-ink-700 sm:mx-6 sm:mt-6"
        >
          {notice}
        </div>
      )}

      {situationError && (
        <div
          role="alert"
          className="mx-5 mt-5 rounded-xl border border-danger-600/25 bg-danger-50 px-4 py-3 text-sm text-ink-700 sm:mx-6 sm:mt-6"
        >
          {situationError}
        </div>
      )}

      <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-xl font-semibold text-ink-900">Pacientes</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500">
            Consulte os pacientes cadastrados, localize registros e acesse os dados disponíveis.
          </p>
        </div>
        <Link
          to="/patients/new"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sage-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Novo paciente
        </Link>
      </div>

      <PatientFilters
        search={search}
        situation={situation}
        resultCount={isPending || isError ? null : filteredPatients.length}
        onSearchChange={setSearch}
        onSituationChange={setSituation}
      />

      <div className="p-5 sm:p-6">{content}</div>
    </section>
  )
}
