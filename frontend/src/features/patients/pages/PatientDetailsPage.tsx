import { ArrowLeft, Pencil } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { normalizeApiError } from '../../../shared/api/errors'
import {
  PatientErrorState,
  PatientLoadingState,
  PatientPageShell,
} from '../components/PatientPageStates'
import { PatientDetails } from '../components/PatientDetails'
import { PatientSituationAction } from '../components/PatientSituationAction'
import { useUpdatePatientSituation } from '../hooks/usePatientMutations'
import { usePatient } from '../hooks/usePatient'
import {
  friendlyPatientLoadError,
  friendlyPatientSituationError,
} from '../utils/patientFormErrors'
import { PATIENT_INVALID_ID_MESSAGE, parsePatientId } from '../utils/patientRoute'

const PAGE_TITLE = 'Detalhes do paciente'
const PAGE_DESCRIPTION = 'Consulte as informações administrativas disponíveis para este paciente.'

const actionClassName =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2'

function isRetryableLoadError(error: unknown): boolean {
  const { code } = normalizeApiError(error)
  return code === 'NETWORK_ERROR' || code === 'INTERNAL_ERROR'
}

function PatientDetailsContent({ patientId }: { patientId: number }) {
  const { data: patient, isPending, isError, error, isFetching, refetch } = usePatient(patientId)
  const situationMutation = useUpdatePatientSituation()
  const situationRequestRef = useRef(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [situationError, setSituationError] = useState<string | null>(null)

  async function handleSituationChange() {
    if (!patient || situationRequestRef.current || situationMutation.isPending) return

    situationRequestRef.current = true
    setSituationError(null)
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
      situationRequestRef.current = false
    }
  }

  if (isPending) {
    return (
      <PatientPageShell title={PAGE_TITLE} description={PAGE_DESCRIPTION}>
        <PatientLoadingState />
      </PatientPageShell>
    )
  }

  if (isError || !patient) {
    return (
      <PatientPageShell title={PAGE_TITLE} description={PAGE_DESCRIPTION}>
        <PatientErrorState
          message={friendlyPatientLoadError(error)}
          onRetry={
            isRetryableLoadError(error)
              ? () => {
                  if (!isFetching) void refetch()
                }
              : undefined
          }
          isRetrying={isFetching}
        />
      </PatientPageShell>
    )
  }

  return (
    <PatientPageShell title={PAGE_TITLE} description={PAGE_DESCRIPTION}>
      <div className="mb-6 flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:justify-between">
        <Link
          to="/patients"
          className={`${actionClassName} border border-line text-ink-700 hover:bg-sage-50 hover:text-sage-800`}
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          Voltar para pacientes
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            to={`/patients/${patient.id}/edit`}
            className={`${actionClassName} bg-sage-700 text-white hover:bg-sage-800`}
          >
            <Pencil aria-hidden="true" className="h-4 w-4 shrink-0" />
            Editar paciente
          </Link>
          <PatientSituationAction
            patient={patient}
            isPending={situationMutation.isPending}
            onConfirm={handleSituationChange}
            className={`${actionClassName} border border-line text-ink-700 hover:bg-sage-50 hover:text-sage-800`}
          />
        </div>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="mb-6 rounded-xl border border-success-600/25 bg-success-50 px-4 py-3 text-sm text-ink-700"
        >
          {notice}
        </div>
      )}

      {situationError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-danger-600/25 bg-danger-50 px-4 py-3 text-sm text-ink-700"
        >
          {situationError}
        </div>
      )}

      <PatientDetails patient={patient} />
    </PatientPageShell>
  )
}

export function PatientDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const patientId = parsePatientId(id)

  if (patientId === null) {
    return (
      <PatientPageShell title={PAGE_TITLE} description={PAGE_DESCRIPTION}>
        <PatientErrorState message={PATIENT_INVALID_ID_MESSAGE} />
      </PatientPageShell>
    )
  }

  return <PatientDetailsContent patientId={patientId} />
}
