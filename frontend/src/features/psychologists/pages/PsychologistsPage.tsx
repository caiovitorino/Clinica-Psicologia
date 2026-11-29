import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { UNSAFE_DataRouterContext, useBlocker } from 'react-router-dom'
import { useAuth } from '../../auth/hooks/useAuth'
import { userKeys } from '../../users/hooks/useUsers'
import type { User } from '../../users/types/user'
import { PsychologistFilters } from '../components/PsychologistFilters'
import type { PsychologistFormHandle } from '../components/PsychologistForm'
import { PsychologistFormPanel } from '../components/PsychologistFormPanel'
import {
  PsychologistEmptyState,
  PsychologistErrorState,
  PsychologistLoadingState,
  PsychologistNoResultsState,
} from '../components/PsychologistListStates'
import { PsychologistTable } from '../components/PsychologistTable'
import { psychologistKeys } from '../hooks/psychologistsKeys'
import { useCreatePsychologist, usePsychologists } from '../hooks/usePsychologists'
import { psychologistCreateSchema } from '../schemas/psychologistSchema'
import type { Psychologist, PsychologistCreateInput } from '../types/psychologist'
import { friendlyPsychologistsListError } from '../utils/psychologistErrors'
import { filterPsychologists } from '../utils/psychologistFilters'
import { canWritePsychologists } from '../utils/psychologistPermissions'

type OperationBlockReason = 'permission' | 'panel' | 'busy'

const BLOCKED_MESSAGES: Record<OperationBlockReason, string> = {
  permission: 'Você não tem permissão para realizar esta operação.',
  panel: 'Feche o painel atual antes de continuar.',
  busy: 'Aguarde a conclusão da operação em andamento.',
}

const UNSAVED_CHANGES_CONFIRMATION = 'Descartar as alterações não salvas?'

interface NavigationBlockerProps {
  shouldBlock: () => boolean
}

// useBlocker exige Data Router. Este componente chama o hook de forma
// incondicional e só é montado quando o contexto de Data Router existe, de modo
// que nenhuma regra dos hooks é violada em routers declarativos.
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

export function PsychologistsPage() {
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [blockedNotice, setBlockedNotice] = useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isCreateInFlight, setIsCreateInFlight] = useState(false)
  const createRequestRef = useRef(false)
  const createPanelRef = useRef(false)
  const formRef = useRef<PsychologistFormHandle>(null)
  const savedRef = useRef(false)

  const { user } = useAuth()
  const canWrite = canWritePsychologists(user?.perfil ?? null)
  const queryClient = useQueryClient()
  const { data, isPending, isFetching, isError, error, refetch } = usePsychologists()
  const createPsychologist = useCreatePsychologist()

  const isCreateBusy = createRequestRef.current || isCreateInFlight || createPsychologist.isPending

  function isWriteInProgress() {
    return isCreateBusy || createRequestRef.current
  }

  function isPanelOpen() {
    return isCreateOpen
  }

  // UNSAFE_DataRouterContext é exatamente o contexto lido por useBlocker no
  // react-router. A decisão é congelada na primeira renderização, mantendo a
  // mesma árvore de componentes durante o ciclo de vida da página.
  const dataRouterAvailable = useContext(UNSAFE_DataRouterContext) !== null
  const shouldUseBlockerRef = useRef(dataRouterAvailable)

  function shouldBlock() {
    if (!isPanelOpen()) return false
    if (isWriteInProgress()) return false
    if (savedRef.current) return false
    return formRef.current?.hasUnsavedChanges() ?? false
  }

  function blockReasonForOpen(): OperationBlockReason | null {
    if (!canWrite) return 'permission'
    if (isPanelOpen()) return 'panel'
    if (isWriteInProgress()) return 'busy'
    return null
  }

  function openCreate() {
    if (!canWrite || isPanelOpen() || isWriteInProgress()) return

    setNotice(null)
    setBlockedNotice(null)
    formRef.current = null
    savedRef.current = false
    createPanelRef.current = true
    setIsCreateOpen(true)
  }

  function handleOpenCreateClick() {
    const reason = blockReasonForOpen()
    if (reason) {
      setBlockedNotice(BLOCKED_MESSAGES[reason])
      return
    }
    openCreate()
  }

  function cancelCreate() {
    createPanelRef.current = false
    formRef.current = null
    savedRef.current = false
    setIsCreateOpen(false)
  }

  async function handleCreateSubmit(input: PsychologistCreateInput) {
    if (!canWrite || !createPanelRef.current || isWriteInProgress()) {
      throw new Error('Não foi possível cadastrar o psicólogo. Tente novamente.')
    }

    const parsed = psychologistCreateSchema.safeParse(input)
    if (!parsed.success) {
      throw new Error('Dados de psicólogo inválidos. Confira os campos e tente novamente.')
    }

    // Revalida no envio usando o cache mais recente, e não o snapshot do formulário.
    const latestUsers = queryClient.getQueryData<User[]>(userKeys.list())
    const latestPsychologists = queryClient.getQueryData<Psychologist[]>(psychologistKeys.list())
    if (!latestUsers || !latestPsychologists) {
      throw new Error('Não foi possível validar o usuário selecionado. Tente novamente.')
    }

    const linkedUserIds = new Set(
      latestPsychologists.map((psychologist) => psychologist.usuario_id),
    )
    const selectedUserStillEligible = latestUsers.some(
      (user) =>
        user.id === parsed.data.usuario_id &&
        user.perfil === 'psicologo' &&
        !linkedUserIds.has(user.id),
    )

    if (!selectedUserStillEligible) {
      throw new Error('O usuário selecionado não está mais disponível. Escolha outro usuário.')
    }

    createRequestRef.current = true
    setIsCreateInFlight(true)
    setBlockedNotice(null)

    try {
      const created = await createPsychologist.mutateAsync(parsed.data)
      if (createPanelRef.current) {
        savedRef.current = true
        formRef.current = null
        createPanelRef.current = false
        setIsCreateOpen(false)
        setNotice(`Psicólogo "${created.usuario.nome}" cadastrado com sucesso.`)
      }
    } finally {
      createRequestRef.current = false
      setIsCreateInFlight(false)
    }
  }

  const psychologists = data ?? []
  const filteredPsychologists = useMemo(
    () => filterPsychologists(psychologists, search),
    [psychologists, search],
  )
  const isCreateButtonBusy = isPanelOpen() || isCreateBusy

  let content: ReactNode

  if (isPending) {
    content = <PsychologistLoadingState />
  } else if (isError) {
    content = (
      <PsychologistErrorState
        message={friendlyPsychologistsListError(error)}
        isRetrying={isFetching}
        onRetry={() => {
          if (!isFetching) void refetch()
        }}
      />
    )
  } else if (psychologists.length === 0) {
    content = <PsychologistEmptyState />
  } else if (filteredPsychologists.length === 0) {
    content = <PsychologistNoResultsState />
  } else {
    content = <PsychologistTable psychologists={filteredPsychologists} />
  }

  return (
    <section className="rounded-card border border-line bg-surface shadow-soft">
      {shouldUseBlockerRef.current && <NavigationBlocker shouldBlock={shouldBlock} />}

      {blockedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mx-5 mt-5 rounded-xl border border-sage-300 bg-sage-50 px-4 py-3 text-sm text-ink-700 sm:mx-6 sm:mt-6"
        >
          {blockedNotice}
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="mx-5 mt-5 rounded-xl border border-success-600/25 bg-success-50 px-4 py-3 text-sm text-ink-700 sm:mx-6 sm:mt-6"
        >
          {notice}
        </div>
      )}

      {isCreateOpen && (
        <div className="border-b border-line p-5 sm:p-6">
          <PsychologistFormPanel
            key="criacao-psicologo"
            submitLabel="Cadastrar psicólogo"
            formRef={formRef}
            onSubmit={handleCreateSubmit}
            onCancel={cancelCreate}
          />
        </div>
      )}

      <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-xl font-semibold text-ink-900">Psicólogos</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500">
            Consulte os psicólogos cadastrados e vincule usuários existentes com perfil de
            psicólogo.
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={handleOpenCreateClick}
            disabled={isCreateButtonBusy}
            aria-busy={isCreateButtonBusy}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sage-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Novo psicólogo
          </button>
        )}
      </div>

      <PsychologistFilters
        search={search}
        resultCount={isPending || isError ? null : filteredPsychologists.length}
        onSearchChange={setSearch}
      />

      <div className="p-5 sm:p-6">{content}</div>
    </section>
  )
}
