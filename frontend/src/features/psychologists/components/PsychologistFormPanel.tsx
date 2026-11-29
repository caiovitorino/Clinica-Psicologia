import { useEffect, useMemo, useState, type Ref } from 'react'
import { useUsers } from '../../users/hooks/useUsers'
import type { User } from '../../users/types/user'
import { usePsychologists } from '../hooks/usePsychologists'
import type { Psychologist, PsychologistCreateInput } from '../types/psychologist'
import { psychologistUserOptionLabel } from '../utils/psychologistFormatters'
import { PsychologistForm, type PsychologistFormHandle } from './PsychologistForm'

interface PsychologistFormPanelProps {
  submitLabel: string
  onSubmit: (input: PsychologistCreateInput) => Promise<void>
  onCancel: () => void
  formRef?: Ref<PsychologistFormHandle>
}

const stateClassName = 'rounded-xl border border-line bg-sage-50/30 px-5 py-8 text-center'
const warningClassName =
  'rounded-xl border border-sage-300 bg-sage-50 px-4 py-3 text-sm text-ink-700'

function eligiblePsychologistUsers(
  users: readonly User[] | undefined,
  psychologists: readonly Psychologist[] | undefined,
): User[] | null {
  if (!users || !psychologists) return null

  const linkedUserIds = new Set(psychologists.map((psychologist) => psychologist.usuario_id))
  return users.filter(
    (user) => user.perfil === 'psicologo' && !linkedUserIds.has(user.id),
  )
}

export function PsychologistFormPanel(props: PsychologistFormPanelProps) {
  const usersQuery = useUsers()
  const psychologistsQuery = usePsychologists()

  const eligibleUsers = useMemo(
    () => eligiblePsychologistUsers(usersQuery.data, psychologistsQuery.data),
    [usersQuery.data, psychologistsQuery.data],
  )

  const validUserIds = useMemo<ReadonlySet<number> | null>(() => {
    if (!eligibleUsers) return null
    return new Set(eligibleUsers.map((user) => user.id))
  }, [eligibleUsers])

  const userOptions = useMemo(
    () =>
      (eligibleUsers ?? []).map((user) => ({
        value: user.id,
        label: psychologistUserOptionLabel(user),
      })),
    [eligibleUsers],
  )

  // O formulário só é montado depois que há um catálogo utilizável. Depois
  // disso ele permanece montado mesmo se as consultas ficarem indisponíveis,
  // evitando perda dos valores digitados. As opções, porém, continuam sendo
  // derivadas somente dos dados atuais das consultas.
  const [hasUsableCatalog, setHasUsableCatalog] = useState(false)

  useEffect(() => {
    if (!hasUsableCatalog && eligibleUsers && eligibleUsers.length > 0) {
      setHasUsableCatalog(true)
    }
  }, [eligibleUsers, hasUsableCatalog])

  const sourceError = usersQuery.isError || psychologistsQuery.isError
  const isFetching = usersQuery.isFetching || psychologistsQuery.isFetching

  function retrySources() {
    if (isFetching) return
    if (usersQuery.isError) void usersQuery.refetch()
    if (psychologistsQuery.isError) void psychologistsQuery.refetch()
  }

  if (!hasUsableCatalog && eligibleUsers === null) {
    if (sourceError) {
      return (
        <div role="alert" className={stateClassName}>
          <p className="text-sm font-medium text-ink-900">
            Não foi possível carregar os usuários disponíveis.
          </p>
          <button
            type="button"
            onClick={retrySources}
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

    return (
      <div role="status" aria-live="polite" className={stateClassName}>
        <p className="text-sm font-medium text-ink-700">Carregando usuários disponíveis...</p>
      </div>
    )
  }

  if (!hasUsableCatalog && eligibleUsers?.length === 0) {
    return (
      <div role="status" aria-live="polite" className={stateClassName}>
        <p className="text-sm font-medium text-ink-900">
          Nenhum usuário psicólogo disponível para cadastro.
        </p>
        <p className="mt-1 text-sm leading-6 text-ink-500">
          Cadastre um usuário com perfil de psicólogo ou aguarde a atualização dos vínculos
          existentes.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {sourceError && (
        <div role="alert" className={warningClassName}>
          <p className="font-medium">
            Os dados de usuários não puderam ser atualizados. Os dados digitados foram preservados.
          </p>
          <button
            type="button"
            onClick={retrySources}
            disabled={isFetching}
            aria-busy={isFetching}
            aria-disabled={isFetching}
            className="mt-3 inline-flex items-center justify-center rounded-xl border border-sage-300 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:bg-sage-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isFetching ? 'Tentando...' : 'Tentar novamente'}
          </button>
        </div>
      )}

      <PsychologistForm
        ref={props.formRef}
        userOptions={userOptions}
        validUserIds={validUserIds}
        submitLabel={props.submitLabel}
        onSubmit={props.onSubmit}
        onCancel={props.onCancel}
      />
    </div>
  )
}
