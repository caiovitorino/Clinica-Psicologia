import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { UNSAFE_DataRouterContext, useBlocker } from 'react-router-dom'
import { useAuth } from '../../auth/hooks/useAuth'
import { UserFilters } from '../components/UserFilters'
import type { UserFormHandle } from '../components/UserForm'
import {
  UserEmptyState,
  UserErrorState,
  UserLoadingState,
  UserNoResultsState,
} from '../components/UserListStates'
import { UserFormPanel, type UserFormPanelSubmitInput } from '../components/UserFormPanel'
import { UserTable } from '../components/UserTable'
import { useCreateUser, useUpdateUser } from '../hooks/useUserMutations'
import { profileKeys } from '../hooks/useProfiles'
import { useUsers } from '../hooks/useUsers'
import type { ProfileCatalogItem } from '../schemas/profileSchema'
import { userCreateSchema, userUpdateSchema } from '../schemas/userSchema'
import type { User, UserSituation } from '../types/user'
import { friendlyUsersListError, friendlyUserSituationError } from '../utils/userErrors'
import { filterUsers, type UserProfileFilter, type UserSituationFilter } from '../utils/userFilters'
import { canWriteUsers } from '../utils/userPermissions'

type OperationBlockReason = 'permission' | 'panel' | 'busy' | 'invalidTransition'

const BLOCKED_MESSAGES: Record<OperationBlockReason, string> = {
  permission: 'Você não tem permissão para realizar esta operação.',
  panel: 'Feche o painel atual antes de continuar.',
  busy: 'Aguarde a conclusão da operação em andamento.',
  invalidTransition: 'Transição de situação não permitida.',
}

const ALLOWED_SITUATION_TRANSITIONS: Record<UserSituation, readonly UserSituation[]> = {
  ativo: ['inativo', 'bloqueado'],
  inativo: ['ativo'],
  bloqueado: ['ativo'],
}

function isAllowedSituationTransition(current: UserSituation, target: UserSituation): boolean {
  return ALLOWED_SITUATION_TRANSITIONS[current].includes(target)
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

export function UsersPage() {
  const [search, setSearch] = useState('')
  const [profile, setProfile] = useState<UserProfileFilter>('todos')
  const [situation, setSituation] = useState<UserSituationFilter>('todos')
  const [notice, setNotice] = useState<string | null>(null)
  const [situationError, setSituationError] = useState<string | null>(null)
  const [blockedNotice, setBlockedNotice] = useState<string | null>(null)
  const [pendingUserId, setPendingUserId] = useState<number | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [isCreateInFlight, setIsCreateInFlight] = useState(false)
  const [isEditInFlight, setIsEditInFlight] = useState(false)
  const situationRequestRef = useRef(false)
  const createRequestRef = useRef(false)
  const editRequestRef = useRef(false)
  const createPanelRef = useRef(false)
  const panelFormRef = useRef<UserFormHandle>(null)
  const panelSavedRef = useRef(false)

  const { user } = useAuth()
  const canWrite = canWriteUsers(user?.perfil ?? null)
  const queryClient = useQueryClient()
  const { data, isPending, isFetching, isError, error, refetch } = useUsers()
  const createUser = useCreateUser()

  // Instância exclusiva da alteração de situação nesta fase.
  const updateUser = useUpdateUser()

  // Instância independente, exclusiva da edição, para não compartilhar o pending.
  const editUser = useUpdateUser()

  // Estado central das operações de escrita: refs síncronas + estado local + isPending.
  const isSituationBusy =
    situationRequestRef.current || pendingUserId !== null || updateUser.isPending
  const isCreateBusy = createRequestRef.current || isCreateInFlight || createUser.isPending
  const isEditBusy = editRequestRef.current || isEditInFlight || editUser.isPending
  const isWriteBusy = isSituationBusy || isCreateBusy || isEditBusy

  function isWriteInProgress() {
    return (
      isWriteBusy ||
      situationRequestRef.current ||
      createRequestRef.current ||
      editRequestRef.current
    )
  }

  function isPanelOpen() {
    return isCreateOpen || editingUser !== null
  }

  // UNSAFE_DataRouterContext é exatamente o contexto lido por useBlocker no
  // react-router. A decisão é congelada na primeira renderização, mantendo a
  // mesma árvore de componentes durante o ciclo de vida da página.
  const dataRouterAvailable = useContext(UNSAFE_DataRouterContext) !== null
  const shouldUseBlockerRef = useRef(dataRouterAvailable)

  function shouldBlock() {
    if (!isPanelOpen()) return false
    if (isWriteInProgress()) return false
    if (panelSavedRef.current) return false
    return panelFormRef.current?.hasUnsavedChanges() ?? false
  }

  function notifyBlocked(reason: OperationBlockReason) {
    setBlockedNotice(BLOCKED_MESSAGES[reason])
  }

  function blockReasonForOpen(): OperationBlockReason | null {
    if (!canWrite) return 'permission'
    if (isPanelOpen()) return 'panel'
    if (isWriteInProgress()) return 'busy'
    return null
  }

  function openCreate() {
    if (!canWrite || isPanelOpen() || isWriteInProgress()) {
      return
    }
    setNotice(null)
    setSituationError(null)
    setBlockedNotice(null)
    panelFormRef.current = null
    panelSavedRef.current = false
    createPanelRef.current = true
    setIsCreateOpen(true)
  }

  function handleOpenCreateClick() {
    const reason = blockReasonForOpen()
    if (reason) {
      notifyBlocked(reason)
      return
    }
    openCreate()
  }

  function openEdit(user: User) {
    if (!canWrite || isPanelOpen() || isWriteInProgress()) {
      return
    }
    setNotice(null)
    setSituationError(null)
    setBlockedNotice(null)
    panelFormRef.current = null
    panelSavedRef.current = false
    createPanelRef.current = false
    setEditingUser(user)
  }

  function handleOpenEditClick(user: User) {
    const reason = blockReasonForOpen()
    if (reason) {
      notifyBlocked(reason)
      return
    }
    openEdit(user)
  }

  async function handleCreateSubmit(input: UserFormPanelSubmitInput) {
    if (!canWrite || editingUser !== null || !createPanelRef.current || isWriteInProgress()) {
      throw new Error('Não foi possível cadastrar o usuário. Tente novamente.')
    }

    const parsed = userCreateSchema.safeParse(input)
    if (!parsed.success) {
      throw new Error('Dados de usuário inválidos. Confira os campos e tente novamente.')
    }

    const catalog = queryClient.getQueryData<ProfileCatalogItem[]>(profileKeys.list())
    const validProfileIds = catalog ? new Set(catalog.map((profile) => profile.id)) : null

    if (
      !validProfileIds ||
      validProfileIds.size === 0 ||
      !validProfileIds.has(parsed.data.perfil_id)
    ) {
      throw new Error('Dados de usuário inválidos. Confira os campos e tente novamente.')
    }

    createRequestRef.current = true
    setIsCreateInFlight(true)
    setBlockedNotice(null)
    try {
      const created = await createUser.mutateAsync(parsed.data)
      if (createPanelRef.current) {
        panelSavedRef.current = true
        panelFormRef.current = null
        createPanelRef.current = false
        setIsCreateOpen(false)
        setNotice(`Usuário "${created.nome}" criado com sucesso.`)
      }
    } finally {
      createRequestRef.current = false
      setIsCreateInFlight(false)
      setBlockedNotice(null)
    }
  }

  async function handleSituationChange(targetUser: User, targetSituacao: UserSituation) {
    if (!canWrite || isWriteInProgress() || isPanelOpen()) {
      return
    }

    if (!isAllowedSituationTransition(targetUser.situacao, targetSituacao)) {
      return
    }

    situationRequestRef.current = true
    setNotice(null)
    setSituationError(null)
    setBlockedNotice(null)
    setPendingUserId(targetUser.id)

    try {
      await updateUser.mutateAsync({ id: targetUser.id, input: { situacao: targetSituacao } })
      setNotice(`Situação de "${targetUser.nome}" alterada com sucesso.`)
    } catch (mutationError) {
      const message = friendlyUserSituationError(mutationError)
      if (message) setSituationError(message)
    } finally {
      setPendingUserId(null)
      situationRequestRef.current = false
      setBlockedNotice(null)
    }
  }

  function handleSituationChangeRequest(targetUser: User, targetSituacao: UserSituation) {
    let reason: OperationBlockReason | null = null

    if (!canWrite) {
      reason = 'permission'
    } else if (isPanelOpen()) {
      reason = 'panel'
    } else if (isWriteInProgress()) {
      reason = 'busy'
    } else if (!isAllowedSituationTransition(targetUser.situacao, targetSituacao)) {
      reason = 'invalidTransition'
    }

    if (reason) {
      notifyBlocked(reason)
      return
    }

    void handleSituationChange(targetUser, targetSituacao)
  }

  async function handleEditSubmit(input: UserFormPanelSubmitInput) {
    if (!canWrite || editingUser === null || isCreateOpen || isWriteInProgress()) {
      throw new Error('Não foi possível atualizar o usuário. Tente novamente.')
    }

    if (!Number.isInteger(editingUser.id) || editingUser.id <= 0) {
      throw new Error('Usuário inválido. Tente novamente.')
    }

    const parsed = userUpdateSchema.safeParse(input)
    if (!parsed.success) {
      throw new Error('Dados de usuário inválidos. Confira os campos e tente novamente.')
    }

    const selectedUser = editingUser
    editRequestRef.current = true
    setIsEditInFlight(true)
    setBlockedNotice(null)
    try {
      const updated = await editUser.mutateAsync({ id: selectedUser.id, input: parsed.data })
      panelSavedRef.current = true
      panelFormRef.current = null
      setEditingUser(null)
      setNotice(`Usuário "${updated.nome}" atualizado com sucesso.`)
    } finally {
      editRequestRef.current = false
      setIsEditInFlight(false)
      setBlockedNotice(null)
    }
  }

  const users = data ?? []
  const filteredUsers = useMemo(
    () => filterUsers(users, search, profile, situation),
    [users, search, profile, situation],
  )
  const pendingUser = users.find((candidate) => candidate.id === pendingUserId)

  const pendingStatus =
    pendingUserId !== null ? `Alterando situação de "${pendingUser?.nome ?? 'usuário'}"...` : null
  const statusMessage = blockedNotice ?? pendingStatus
  const isCreateButtonBusy = isPanelOpen() || isWriteBusy

  let content: ReactNode

  if (isPending) {
    content = <UserLoadingState />
  } else if (isError) {
    content = (
      <UserErrorState
        message={friendlyUsersListError(error)}
        isRetrying={isFetching}
        onRetry={() => {
          if (!isFetching) void refetch()
        }}
      />
    )
  } else if (users.length === 0) {
    content = <UserEmptyState />
  } else if (filteredUsers.length === 0) {
    content = <UserNoResultsState />
  } else {
    content = (
      <UserTable
        users={filteredUsers}
        canWrite={
          canWrite &&
          !isPanelOpen() &&
          !createUser.isPending &&
          !updateUser.isPending &&
          !editUser.isPending
        }
        onEdit={handleOpenEditClick}
        onSituationChange={handleSituationChangeRequest}
        isSituationPending={updateUser.isPending}
        isWriteBusy={isWriteBusy}
        pendingUserId={pendingUserId}
      />
    )
  }

  return (
    <section className="rounded-card border border-line bg-surface shadow-soft">
      {shouldUseBlockerRef.current && <NavigationBlocker shouldBlock={shouldBlock} />}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mx-5 mt-5 rounded-xl border border-sage-300 bg-sage-50 px-4 py-3 text-sm text-ink-700 sm:mx-6 sm:mt-6"
        >
          {statusMessage}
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

      {situationError && (
        <div
          role="alert"
          className="mx-5 mt-5 rounded-xl border border-danger-600/25 bg-danger-50 px-4 py-3 text-sm text-ink-700 sm:mx-6 sm:mt-6"
        >
          {situationError}
        </div>
      )}

      {isCreateOpen && (
        <div className="border-b border-line p-5 sm:p-6">
          <UserFormPanel
            key="criacao-usuario"
            mode="create"
            submitLabel="Cadastrar usuário"
            formRef={panelFormRef}
            onSubmit={handleCreateSubmit}
            onCancel={() => {
              createPanelRef.current = false
              panelFormRef.current = null
              panelSavedRef.current = false
              setIsCreateOpen(false)
            }}
          />
        </div>
      )}

      {editingUser && (
        <div className="border-b border-line p-5 sm:p-6">
          <UserFormPanel
            key={`edicao-usuario-${editingUser.id}`}
            mode="edit"
            user={editingUser}
            submitLabel="Salvar alterações"
            formRef={panelFormRef}
            onSubmit={handleEditSubmit}
            onCancel={() => {
              panelFormRef.current = null
              panelSavedRef.current = false
              setEditingUser(null)
            }}
          />
        </div>
      )}

      <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-xl font-semibold text-ink-900">Usuários</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-500">
            Consulte os usuários cadastrados, filtre por perfil e situação e altere a situação
            quando necessário.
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
            Novo usuário
          </button>
        )}
      </div>

      <UserFilters
        search={search}
        profile={profile}
        situation={situation}
        resultCount={isPending || isError ? null : filteredUsers.length}
        onSearchChange={setSearch}
        onProfileChange={setProfile}
        onSituationChange={setSituation}
      />

      <div className="p-5 sm:p-6">{content}</div>
    </section>
  )
}
