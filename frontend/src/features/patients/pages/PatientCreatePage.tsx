import { ArrowLeft } from 'lucide-react'
import { useContext, useEffect, useRef } from 'react'
import { UNSAFE_DataRouterContext, useBlocker, useNavigate } from 'react-router-dom'
import {
  PatientForm,
  toPatientCreateInput,
  type PatientFormHandle,
  type PatientFormValues,
} from '../components/PatientForm'
import { useCreatePatient } from '../hooks/usePatientMutations'

const UNSAVED_CHANGES_CONFIRMATION = 'Descartar as alterações não salvas?'

interface NavigationBlockerProps {
  shouldBlock: () => boolean
}

// useBlocker é chamado de forma incondicional dentro deste componente. Ele só é
// montado quando existe Data Router, então a regra dos hooks é preservada e o
// hook nunca é avaliado em um router declarativo (MemoryRouter/AppRouter).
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

export function PatientCreatePage() {
  const navigate = useNavigate()
  const formRef = useRef<PatientFormHandle>(null)
  const savedRef = useRef(false)
  const createPatient = useCreatePatient()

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
    await createPatient.mutateAsync(toPatientCreateInput(values))
    savedRef.current = true
    navigate('/patients', {
      replace: true,
      state: { patientNotice: 'Paciente cadastrado com sucesso.' },
    })
  }

  return (
    <section className="rounded-card border border-line bg-surface shadow-soft">
      {shouldUseBlockerRef.current && <NavigationBlocker shouldBlock={shouldBlock} />}
      <div className="border-b border-line p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-ink-900">Novo paciente</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500">
          Preencha os dados para cadastrar um novo paciente. Os campos obrigatórios estão marcados.
        </p>
      </div>

      <div className="p-5 sm:p-6">
        <PatientForm
          ref={formRef}
          submitLabel="Cadastrar paciente"
          onSubmit={handleSubmit}
          onCancel={() => navigate('/patients')}
        />
      </div>

      <div className="border-t border-line px-5 py-4 sm:px-6">
        <button
          type="button"
          onClick={() => formRef.current?.requestCancel()}
          disabled={createPatient.isPending}
          className="inline-flex items-center gap-2 text-sm font-semibold text-sage-700 transition-colors hover:text-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Voltar para pacientes
        </button>
      </div>
    </section>
  )
}
