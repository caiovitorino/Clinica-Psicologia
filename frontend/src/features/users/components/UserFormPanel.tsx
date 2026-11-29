import { useEffect, useMemo, useState, type Ref } from 'react'
import { useProfiles } from '../hooks/useProfiles'
import type { ProfileCatalogItem } from '../schemas/profileSchema'
import type { User, UserCreateInput, UserUpdateInput } from '../types/user'
import { toUserProfileOptions } from '../utils/toUserProfileOptions'
import { UserForm, type UserFormHandle } from './UserForm'

export type UserFormPanelSubmitInput = UserCreateInput | UserUpdateInput

interface UserFormPanelBaseProps {
  submitLabel: string
  onSubmit: (input: UserFormPanelSubmitInput) => Promise<void>
  onCancel: () => void
  formRef?: Ref<UserFormHandle>
}

export type UserFormPanelProps =
  | ({ mode: 'create' } & UserFormPanelBaseProps)
  | ({ mode: 'edit'; user: User } & UserFormPanelBaseProps)

const stateClassName = 'rounded-xl border border-line bg-sage-50/30 px-5 py-8 text-center'
const warningClassName =
  'rounded-xl border border-sage-300 bg-sage-50 px-4 py-3 text-sm text-ink-700'

function profileSignature(profiles: readonly ProfileCatalogItem[]): string {
  return profiles
    .map(({ id, nome }) => `${id}:${nome}`)
    .sort()
    .join('|')
}

export function UserFormPanel(props: UserFormPanelProps) {
  const { data, isPending, isError, isFetching, refetch } = useProfiles()
  const editingUser = props.mode === 'edit' ? props.user : null
  const sessionKey = props.mode === 'edit' ? `edit:${props.user.id}` : 'create'

  const firstUsableProfiles = useMemo<ProfileCatalogItem[] | null>(() => {
    if (!data || data.length === 0) return null
    if (editingUser && !data.some((profile) => profile.id === editingUser.perfil_id)) return null
    return data
  }, [data, editingUser])

  const [snapshotState, setSnapshotState] = useState<{
    key: string
    profiles: ProfileCatalogItem[]
  } | null>(null)

  const snapshot = snapshotState?.key === sessionKey ? snapshotState.profiles : null
  const frozenProfiles = snapshot ?? firstUsableProfiles

  useEffect(() => {
    if (snapshot === null && firstUsableProfiles !== null) {
      setSnapshotState({ key: sessionKey, profiles: firstUsableProfiles })
    }
  }, [snapshot, firstUsableProfiles, sessionKey])

  const profileOptions = useMemo(
    () => (frozenProfiles === null ? [] : toUserProfileOptions(frozenProfiles)),
    [frozenProfiles],
  )
  const catalogUnavailable = isError || data === undefined
  const catalogEmpty = data !== undefined && data.length === 0
  const catalogChanged =
    frozenProfiles !== null &&
    data !== undefined &&
    profileSignature(data) !== profileSignature(frozenProfiles)

  const validProfileIds = useMemo<ReadonlySet<number> | null>(() => {
    if (isError || data === undefined) return null
    return new Set(data.map((profile) => profile.id))
  }, [isError, data])

  function retryCatalog() {
    if (isFetching) return
    void refetch()
  }

  if (frozenProfiles === null) {
    if (isPending) {
      return (
        <div role="status" aria-live="polite" className={stateClassName}>
          <p className="text-sm font-medium text-ink-700">Carregando perfis disponíveis...</p>
        </div>
      )
    }

    if (isError) {
      return (
        <div role="alert" className={stateClassName}>
          <p className="text-sm font-medium text-ink-900">
            Não foi possível carregar os perfis disponíveis.
          </p>
          <button
            type="button"
            onClick={retryCatalog}
            disabled={isFetching}
            aria-busy={isFetching}
            aria-disabled={isFetching}
            className="mt-4 inline-flex items-center justify-center rounded-xl bg-sage-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isFetching ? 'Tentando...' : 'Tentar novamente'}
          </button>
        </div>
      )
    }

    if ((data ?? []).length === 0) {
      return (
        <div role="status" aria-live="polite" className={stateClassName}>
          <p className="text-sm font-medium text-ink-900">
            Não existem perfis disponíveis no momento.
          </p>
          <p className="mt-1 text-sm leading-6 text-ink-500">
            Não é possível continuar até que o catálogo de perfis esteja disponível.
          </p>
        </div>
      )
    }

    if (editingUser) {
      return (
        <div role="alert" className={stateClassName}>
          <p className="text-sm font-medium text-ink-900">
            O perfil deste usuário não está disponível no catálogo.
          </p>
          <p className="mt-1 text-sm leading-6 text-ink-500">
            Atualize o catálogo de perfis antes de editar este usuário.
          </p>
        </div>
      )
    }

    return (
      <div role="status" aria-live="polite" className={stateClassName}>
        <p className="text-sm font-medium text-ink-700">Carregando perfis disponíveis...</p>
      </div>
    )
  }

  const formProps = {
    submitLabel: props.submitLabel,
    onSubmit: props.onSubmit,
    onCancel: props.onCancel,
    validProfileIds,
  }

  const form = editingUser ? (
    <UserForm
      ref={props.formRef}
      key={sessionKey}
      mode="edit"
      user={editingUser}
      profileOptions={profileOptions}
      {...formProps}
    />
  ) : (
    <UserForm
      ref={props.formRef}
      key={sessionKey}
      mode="create"
      profileOptions={profileOptions}
      {...formProps}
    />
  )

  return (
    <div className="space-y-5">
      {catalogUnavailable && (
        <div role="alert" className={warningClassName}>
          <p className="font-medium">
            O catálogo de perfis não pôde ser atualizado. Os dados digitados foram preservados.
          </p>
          <button
            type="button"
            onClick={retryCatalog}
            disabled={isFetching}
            aria-busy={isFetching}
            aria-disabled={isFetching}
            className="mt-3 inline-flex items-center justify-center rounded-xl border border-sage-300 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-sage-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isFetching ? 'Tentando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      {!catalogUnavailable && catalogEmpty && (
        <div role="status" aria-live="polite" className={warningClassName}>
          <p className="font-medium">
            O catálogo de perfis está vazio. Os dados digitados foram preservados.
          </p>
          <p className="mt-1 text-xs leading-5 text-ink-500">
            Não será possível salvar até que um perfil válido esteja disponível.
          </p>
        </div>
      )}

      {!catalogUnavailable && !catalogEmpty && catalogChanged && (
        <div role="status" aria-live="polite" className={warningClassName}>
          <p className="font-medium">
            O catálogo de perfis foi atualizado. Confira o perfil selecionado antes de salvar.
          </p>
        </div>
      )}

      {form}
    </div>
  )
}
