import { useContext, useEffect, useRef } from 'react'
import {
  UNSAFE_DataRouterContext,
  useBlocker,
  useNavigate,
  useParams,
} from 'react-router-dom'
import {
  PatientForm,
  type PatientFormHandle,
  type PatientFormValues,
} from '../components/PatientForm'
import {
  PatientErrorState,
  PatientLoadingState,
  PatientPageShell,
} from '../components/PatientPageStates'
import { usePatient } from '../hooks/usePatient'
import { useUpdatePatient } from '../hooks/usePatientMutations'
import type { PatientUpdateInput } from '../types/patient'
import { friendlyPatientLoadError } from '../utils/patientFormErrors'
import { PATIENT_INVALID_ID_MESSAGE, parsePatientId } from '../utils/patientRoute'

const PAGE_TITLE = 'Editar paciente'
const PAGE_DESCRIPTION = 'Atualize os dados cadastrados. Somente os campos alterados serão enviados.'
const UNSAVED_CHANGES_CONFIRMATION = 'Descartar as alterações não salvas?'

interface NavigationBlockerProps {
  shouldBlock: () => boolean
}

// Blocker isolado: todos os hooks são incondicionais aqui, e este componente só
// é montado sob um Data Router. Em routers declarativos ele nunca é renderizado.
function NavigationBlocker({ shouldBlock }: NavigationBlockerProps) {
  const blockedKeyRef = useRef<string | null>(null)

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (
      currentLocation.pathname === nextLocation.pathname &&
      currentLocation.search === nextLocation.search &&
      currentLocation.hash === nextLocation.hash
    ) {
      return false
    }
    return shouldBlock()
  })

  useEffect(() => {
    if (blocker.state === 'unblocked') {
      blockedKeyRef.current = null
      return
    }
    if (blocker.state !== 'blocked') return

    const key = blocker.location.key
    if (blockedKeyRef.current === key) return
    blockedKeyRef.current = key

    if (window.confirm(UNSAVED_CHANGES_CONFIRMATION)) {
      blocker.proceed()
    } else {
      blocker.reset()
    }
  }, [blocker])

  return null
}

function PatientEditContent({ patientId }: { patientId: number }) {
  const navigate = useNavigate()
  const formRef = useRef<PatientFormHandle>(null)
  const savedRef = useRef(false)
  const { data: patient, isPending, isError, error } = usePatient(patientId)
  const updatePatient = useUpdatePatient()

  // UNSAFE_DataRouterContext é exatamente o contexto lido por useBlocker no
  // react-router. A decisão é congelada na primeira renderização, mantendo a
  // mesma árvore de componentes durante o ciclo de vida da página.
  const dataRouterAvailable = useContext(UNSAFE_DataRouterContext) !== null
  const shouldUseBlockerRef = useRef(dataRouterAvailable)

  function shouldBlock() {
    if (savedRef.current) return false
    return formRef.current?.hasUnsavedChanges() ?? false
  }

  async function handleSubmit(values: PatientFormValues) {
    if (!patient) return

    const input: PatientUpdateInput = {
      nome: values.nome,
      email: values.email === '' ? null : values.email,
      telefone: values.telefone === '' ? null : values.telefone,
      data_nascimento: values.data_nascimento,
      contato_emergencia: values.contato_emergencia === '' ? null : values.contato_emergencia,
      observacoes_administrativas:
        values.observacoes_administrativas === '' ? null : values.observacoes_administrativas,
    }

    await updatePatient.mutateAsync({ id: patient.id, original: patient, input })
    savedRef.current = true
    navigate('/patients', {
      replace: true,
      state: { patientNotice: 'Paciente atualizado com sucesso.' },
    })
  }

  if (isPending) {
    return (
      <PatientPageShell title={PAGE_TITLE} description={PAGE_DESCRIPTION}>
        {shouldUseBlockerRef.current && <NavigationBlocker shouldBlock={shouldBlock} />}
        <PatientLoadingState />
      </PatientPageShell>
    )
  }

  if (isError || !patient) {
    return (
      <PatientPageShell title={PAGE_TITLE} description={PAGE_DESCRIPTION}>
        {shouldUseBlockerRef.current && <NavigationBlocker shouldBlock={shouldBlock} />}
        <PatientErrorState message={friendlyPatientLoadError(error)} />
      </PatientPageShell>
    )
  }

  return (
    <PatientPageShell title={PAGE_TITLE} description={PAGE_DESCRIPTION}>
      {shouldUseBlockerRef.current && <NavigationBlocker shouldBlock={shouldBlock} />}
      <PatientForm
        ref={formRef}
        patient={patient}
        submitLabel="Salvar alterações"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/patients')}
      />
    </PatientPageShell>
  )
}

export function PatientEditPage() {
  const { id } = useParams<{ id: string }>()
  const patientId = parsePatientId(id)

  if (patientId === null) {
    return (
      <PatientPageShell title={PAGE_TITLE} description={PAGE_DESCRIPTION}>
        <PatientErrorState message={PATIENT_INVALID_ID_MESSAGE} />
      </PatientPageShell>
    )
  }

  return <PatientEditContent patientId={patientId} />
}
