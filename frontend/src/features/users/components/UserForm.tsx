import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import {
  forwardRef,
  useId,
  useImperativeHandle,
  useState,
  type ReactNode,
} from 'react'
import { useForm, useWatch, type Resolver } from 'react-hook-form'
import { useBeforeUnload } from 'react-router-dom'
import { z } from 'zod'
import {
  userEmailSchema,
  userNameSchema,
  userPasswordSchema,
  userProfileIdSchema,
} from '../schemas/userFieldRules'
import { userCreateSchema, userUpdateSchema } from '../schemas/userSchema'
import type { User, UserCreateInput, UserUpdateInput } from '../types/user'
import { friendlyUserFormError } from '../utils/userErrors'

export interface UserProfileOption {
  value: number
  label: string
}

export interface UserFormValues {
  nome: string
  email: string
  perfil_id: number
  senha: string
}

export interface UserFormHandle {
  requestCancel: () => void
  hasUnsavedChanges: () => boolean
}

interface UserFormProps {
  mode: 'create' | 'edit'
  user?: User
  profileOptions: readonly UserProfileOption[]
  submitLabel: string
  onSubmit: (input: UserCreateInput | UserUpdateInput) => Promise<void>
  onCancel: () => void
  /**
   * undefined: sem validação externa de catálogo.
   * null: catálogo indisponível; bloqueia o envio até a consulta ser recuperada.
   * Set: IDs de perfil atualmente válidos no catálogo.
   */
  validProfileIds?: ReadonlySet<number> | null
}

const createFormSchema = z.object({
  nome: userNameSchema,
  email: userEmailSchema,
  perfil_id: userProfileIdSchema,
  senha: userPasswordSchema,
})

const editFormSchema = z.object({
  nome: userNameSchema,
  email: userEmailSchema,
  perfil_id: userProfileIdSchema,
  senha: z.string(),
})

const inputClassName =
  'w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink-900 placeholder:text-ink-500/70 focus:border-sage-400 focus:outline-none focus:ring-2 focus:ring-sage-200 disabled:cursor-not-allowed disabled:opacity-70 aria-[invalid=true]:border-danger-600 aria-[invalid=true]:focus:ring-danger-600/20'

interface FieldProps {
  id: string
  label: string
  required?: boolean
  error?: string
  children: ReactNode
}

function Field({ id, label, required, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink-700">
        {label}
        {required ? (
          <>
            <span className="text-danger-600" aria-hidden="true">
              {' '}
              *
            </span>
            <span className="sr-only"> obrigatório</span>
          </>
        ) : (
          <span className="ml-1 text-xs font-normal text-ink-500">(opcional)</span>
        )}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-xs text-danger-600">
          {error}
        </p>
      )}
    </div>
  )
}

function toFormValues(user?: User): UserFormValues {
  if (!user) {
    return { nome: '', email: '', perfil_id: 0, senha: '' }
  }

  return {
    nome: user.nome,
    email: user.email,
    perfil_id: user.perfil_id,
    senha: '',
  }
}

export function toUserCreateInput(values: UserFormValues): UserCreateInput {
  return userCreateSchema.parse({
    nome: values.nome,
    email: values.email,
    perfil_id: values.perfil_id,
    senha: values.senha,
  })
}

export function toUserUpdateInput(values: UserFormValues): UserUpdateInput {
  return userUpdateSchema.parse({
    nome: values.nome,
    email: values.email,
    perfil_id: values.perfil_id,
  })
}

export const UserForm = forwardRef<UserFormHandle, UserFormProps>(function UserForm(
  { mode, user, profileOptions, submitLabel, onSubmit, onCancel, validProfileIds },
  ref,
) {
  if (mode === 'edit' && !user) {
    throw new Error('user é obrigatório quando mode é edit')
  }

  const formId = useId()
  const formErrorId = useId()
  const nomeId = `${formId}-nome`
  const emailId = `${formId}-email`
  const perfilId = `${formId}-perfil`
  const senhaId = `${formId}-senha`
  const [formError, setFormError] = useState<string | null>(null)

  const resolver = (mode === 'create'
    ? zodResolver(createFormSchema)
    : zodResolver(editFormSchema)) as Resolver<UserFormValues>

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UserFormValues>({
    resolver,
    defaultValues: toFormValues(user),
    mode: 'onBlur',
  })

  const watchedProfileId = useWatch({ control, name: 'perfil_id' })

  const profileCatalogUnavailable = validProfileIds === null
  const selectedProfileValue = Number(watchedProfileId)
  const selectedProfileRemoved =
    validProfileIds !== undefined &&
    validProfileIds !== null &&
    selectedProfileValue > 0 &&
    !validProfileIds.has(selectedProfileValue)

  const profileValidationMessage = profileCatalogUnavailable
    ? 'Não foi possível validar o perfil selecionado. Tente novamente.'
    : selectedProfileRemoved
      ? 'O perfil selecionado não está mais disponível. Escolha outro perfil.'
      : null

  const perfilError = profileValidationMessage ?? errors.perfil_id?.message
  const isBusy = isSubmitting
  const hasUnsavedChanges = isDirty && !isBusy

  useBeforeUnload((event) => {
    if (hasUnsavedChanges) event.preventDefault()
  })

  const onValidSubmit = handleSubmit(async (values) => {
    setFormError(null)

    if (profileValidationMessage) {
      return
    }

    try {
      const input = mode === 'create' ? toUserCreateInput(values) : toUserUpdateInput(values)
      await onSubmit(input)
    } catch (error) {
      const message = friendlyUserFormError(error)
      if (!message) throw error
      setFormError(message)
    }
  })

  function requestCancel() {
    if (hasUnsavedChanges && !window.confirm('Descartar as alterações não salvas?')) return
    onCancel()
  }

  useImperativeHandle(
    ref,
    () => ({ requestCancel, hasUnsavedChanges: () => hasUnsavedChanges }),
    [requestCancel, hasUnsavedChanges],
  )

  return (
    <form onSubmit={onValidSubmit} noValidate className="space-y-6">
      {formError && (
        <div
          id={formErrorId}
          role="alert"
          className="rounded-xl border border-danger-600/25 bg-danger-50 px-4 py-3 text-sm text-danger-600"
        >
          {formError}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Field id={nomeId} label="Nome" required error={errors.nome?.message}>
          <input
            id={nomeId}
            type="text"
            autoComplete="name"
            placeholder="Nome completo"
            required
            disabled={isBusy}
            aria-invalid={errors.nome ? true : undefined}
            aria-describedby={errors.nome ? `${nomeId}-error` : undefined}
            className={inputClassName}
            {...register('nome')}
          />
        </Field>

        <Field id={emailId} label="E-mail" required error={errors.email?.message}>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            placeholder="nome@exemplo.com"
            required
            disabled={isBusy}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? `${emailId}-error` : undefined}
            className={inputClassName}
            {...register('email')}
          />
        </Field>

        <Field id={perfilId} label="Perfil" required error={perfilError}>
          <select
            id={perfilId}
            required
            disabled={isBusy}
            aria-invalid={perfilError ? true : undefined}
            aria-describedby={perfilError ? `${perfilId}-error` : undefined}
            className={inputClassName}
            {...register('perfil_id')}
          >
            <option value={0}>Selecione um perfil</option>
            {profileOptions.map((option) => {
              const isOptionValid =
                validProfileIds === undefined ||
                validProfileIds === null ||
                validProfileIds.has(option.value)

              return (
                <option key={option.value} value={option.value} disabled={!isOptionValid}>
                  {option.label}
                </option>
              )
            })}
          </select>
        </Field>

        {mode === 'create' && (
          <Field id={senhaId} label="Senha" required error={errors.senha?.message}>
            <input
              id={senhaId}
              type="password"
              autoComplete="new-password"
              required
              disabled={isBusy}
              aria-invalid={errors.senha ? true : undefined}
              aria-describedby={errors.senha ? `${senhaId}-error` : undefined}
              className={inputClassName}
              {...register('senha')}
            />
          </Field>
        )}
      </div>

      <p className="text-xs text-ink-500">
        Campos marcados com <span className="text-danger-600">*</span> são obrigatórios.
      </p>

      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={requestCancel}
          disabled={isBusy}
          className="inline-flex items-center justify-center rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink-700 transition-colors hover:bg-sage-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isBusy || profileValidationMessage !== null}
          aria-busy={isBusy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sage-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isBusy ? (
            <>
              <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : (
            submitLabel
          )}
        </button>
      </div>
    </form>
  )
})
