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
import { psychologistCreateSchema } from '../schemas/psychologistSchema'
import type { PsychologistCreateInput } from '../types/psychologist'
import { friendlyPsychologistFormError } from '../utils/psychologistErrors'

export interface PsychologistUserOption {
  value: number
  label: string
}

export interface PsychologistFormHandle {
  requestCancel: () => void
  hasUnsavedChanges: () => boolean
}

interface PsychologistFormProps {
  userOptions: readonly PsychologistUserOption[]
  /** null: não foi possível validar; Set: ids atualmente elegíveis. */
  validUserIds: ReadonlySet<number> | null
  submitLabel: string
  onSubmit: (input: PsychologistCreateInput) => Promise<void>
  onCancel: () => void
  isBusy?: boolean
}

const defaultValues: PsychologistCreateInput = {
  usuario_id: 0,
  crp: '',
  area_atuacao: '',
}

const inputClassName =
  'w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink-900 placeholder:text-ink-500/70 focus:border-sage-400 focus:outline-none focus:ring-2 focus:ring-sage-200 disabled:cursor-not-allowed disabled:opacity-70 aria-[invalid=true]:border-danger-600 aria-[invalid=true]:focus:ring-danger-600/20'

interface FieldProps {
  id: string
  label: string
  error?: string
  children: ReactNode
}

function Field({ id, label, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink-700">
        {label}
        <span className="text-danger-600" aria-hidden="true">
          {' '}
          *
        </span>
        <span className="sr-only"> obrigatório</span>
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

export function toPsychologistCreateInput(
  values: PsychologistCreateInput,
): PsychologistCreateInput {
  return psychologistCreateSchema.parse(values)
}

export const PsychologistForm = forwardRef<PsychologistFormHandle, PsychologistFormProps>(
  function PsychologistForm(
    { userOptions, validUserIds, submitLabel, onSubmit, onCancel, isBusy = false },
    ref,
  ) {
    const formId = useId()
    const formErrorId = useId()
    const usuarioId = `${formId}-usuario`
    const crpId = `${formId}-crp`
    const areaId = `${formId}-area`
    const [formError, setFormError] = useState<string | null>(null)

    const resolver = zodResolver(psychologistCreateSchema) as Resolver<PsychologistCreateInput>
    const {
      register,
      control,
      handleSubmit,
      formState: { errors, isDirty, isSubmitting },
    } = useForm<PsychologistCreateInput>({
      resolver,
      defaultValues,
      mode: 'onBlur',
    })

    const selectedUsuarioId = Number(useWatch({ control, name: 'usuario_id' }))
    const usersUnavailable = validUserIds === null
    const selectedUserRemoved =
      validUserIds !== null && selectedUsuarioId > 0 && !validUserIds.has(selectedUsuarioId)

    const userValidationMessage = usersUnavailable
      ? 'Não foi possível validar o usuário selecionado. Tente novamente.'
      : selectedUserRemoved
        ? 'O usuário selecionado não está mais disponível. Escolha outro usuário.'
        : null

    const usuarioError = userValidationMessage ?? errors.usuario_id?.message
    const busy = isBusy || isSubmitting
    const hasUnsavedChanges = isDirty && !busy

    useBeforeUnload((event) => {
      if (hasUnsavedChanges) event.preventDefault()
    })

    const onValidSubmit = handleSubmit(async (values) => {
      setFormError(null)

      if (userValidationMessage) return

      try {
        await onSubmit(toPsychologistCreateInput(values))
      } catch (error) {
        const message = friendlyPsychologistFormError(error)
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
          <Field id={usuarioId} label="Usuário" error={usuarioError}>
            <select
              id={usuarioId}
              required
              disabled={busy}
              aria-invalid={usuarioError ? true : undefined}
              aria-describedby={usuarioError ? `${usuarioId}-error` : undefined}
              className={inputClassName}
              {...register('usuario_id')}
            >
              <option value={0}>Selecione um usuário</option>
              {userOptions.map((option) => {
                const isOptionValid =
                  validUserIds === null || validUserIds.has(option.value)

                return (
                  <option key={option.value} value={option.value} disabled={!isOptionValid}>
                    {option.label}
                  </option>
                )
              })}
            </select>
          </Field>

          <Field id={crpId} label="CRP" error={errors.crp?.message}>
            <input
              id={crpId}
              type="text"
              placeholder="CRP-12345"
              required
              disabled={busy}
              aria-invalid={errors.crp ? true : undefined}
              aria-describedby={errors.crp ? `${crpId}-error` : undefined}
              className={inputClassName}
              {...register('crp')}
            />
          </Field>

          <Field id={areaId} label="Área de atuação" error={errors.area_atuacao?.message}>
            <input
              id={areaId}
              type="text"
              placeholder="Psicologia Clínica"
              required
              disabled={busy}
              aria-invalid={errors.area_atuacao ? true : undefined}
              aria-describedby={errors.area_atuacao ? `${areaId}-error` : undefined}
              className={inputClassName}
              {...register('area_atuacao')}
            />
          </Field>
        </div>

        <p className="text-xs text-ink-500">
          Selecione um usuário já cadastrado com perfil de psicólogo. Campos marcados com{' '}
          <span className="text-danger-600">*</span> são obrigatórios.
        </p>

        <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={requestCancel}
            disabled={busy}
            className="inline-flex items-center justify-center rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink-700 transition-colors hover:bg-sage-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={busy || userValidationMessage !== null}
            aria-busy={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sage-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {busy ? (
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
  },
)
