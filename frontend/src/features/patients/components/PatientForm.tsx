import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import {
  forwardRef,
  useId,
  useImperativeHandle,
  useState,
  type ReactNode,
} from 'react'
import { useForm } from 'react-hook-form'
import { useBeforeUnload } from 'react-router-dom'
import { z } from 'zod'
import {
  PATIENT_CONTACT_MAX_LENGTH,
  PATIENT_DATE_ONLY_MESSAGE,
  PATIENT_DATE_ONLY_PATTERN,
  PATIENT_EMAIL_INVALID_MESSAGE,
  PATIENT_EMAIL_MAX_LENGTH,
  PATIENT_NAME_MAX_LENGTH,
  PATIENT_NAME_MAX_MESSAGE,
  PATIENT_NAME_MIN_LENGTH,
  PATIENT_NAME_MIN_MESSAGE,
  PATIENT_PHONE_MAX_LENGTH,
  patientMaxLengthMessage,
} from '../schemas/patientFieldRules'
import {
  patientCreateSchema,
  type PatientCreateValues,
} from '../schemas/patientSchema'
import type { Patient } from '../types/patient'
import { toDateInputValue } from '../utils/patientFormat'
import { friendlyPatientFormError } from '../utils/patientFormErrors'

const patientFormSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(PATIENT_NAME_MIN_LENGTH, PATIENT_NAME_MIN_MESSAGE)
    .max(PATIENT_NAME_MAX_LENGTH, PATIENT_NAME_MAX_MESSAGE),
  email: z.union([
    z.literal(''),
    z
      .string()
      .trim()
      .toLowerCase()
      .email(PATIENT_EMAIL_INVALID_MESSAGE)
      .max(PATIENT_EMAIL_MAX_LENGTH, patientMaxLengthMessage(PATIENT_EMAIL_MAX_LENGTH)),
  ]),
  telefone: z
    .string()
    .trim()
    .max(PATIENT_PHONE_MAX_LENGTH, patientMaxLengthMessage(PATIENT_PHONE_MAX_LENGTH)),
  data_nascimento: z.string().regex(PATIENT_DATE_ONLY_PATTERN, PATIENT_DATE_ONLY_MESSAGE),
  contato_emergencia: z
    .string()
    .trim()
    .max(PATIENT_CONTACT_MAX_LENGTH, patientMaxLengthMessage(PATIENT_CONTACT_MAX_LENGTH)),
  observacoes_administrativas: z.string().trim(),
})

export type PatientFormValues = z.infer<typeof patientFormSchema>

interface PatientFormProps {
  patient?: Patient
  submitLabel: string
  onSubmit: (values: PatientFormValues) => Promise<void>
  onCancel: () => void
}

export interface PatientFormHandle {
  requestCancel: () => void
  hasUnsavedChanges: () => boolean
}

const inputClassName =
  'w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink-900 placeholder:text-ink-500/70 focus:border-sage-400 focus:outline-none focus:ring-2 focus:ring-sage-200 disabled:cursor-not-allowed disabled:opacity-70 aria-[invalid=true]:border-danger-600 aria-[invalid=true]:focus:ring-danger-600/20'

const textareaClassName = `${inputClassName} min-h-24 resize-y`

function toFormValues(patient?: Patient): PatientFormValues {
  if (!patient) {
    return {
      nome: '',
      email: '',
      telefone: '',
      data_nascimento: '',
      contato_emergencia: '',
      observacoes_administrativas: '',
    }
  }

  return {
    nome: patient.nome,
    email: patient.email ?? '',
    telefone: patient.telefone ?? '',
    data_nascimento: toDateInputValue(patient.data_nascimento),
    contato_emergencia: patient.contato_emergencia ?? '',
    observacoes_administrativas: patient.observacoes_administrativas ?? '',
  }
}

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

export const PatientForm = forwardRef<PatientFormHandle, PatientFormProps>(function PatientForm(
  { patient, submitLabel, onSubmit, onCancel },
  ref,
) {
  const formErrorId = useId()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: toFormValues(patient),
    mode: 'onBlur',
  })

  const isBusy = isSubmitting
  const hasUnsavedChanges = isDirty && !isBusy

  useBeforeUnload((event) => {
    if (hasUnsavedChanges) event.preventDefault()
  })

  const onValidSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      await onSubmit(values)
    } catch (error) {
      setFormError(friendlyPatientFormError(error))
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
    <>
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
          <Field id="patient-nome" label="Nome" required error={errors.nome?.message}>
            <input
              id="patient-nome"
              type="text"
              autoComplete="name"
              placeholder="Nome completo"
              required
              disabled={isBusy}
              aria-invalid={errors.nome ? true : undefined}
              aria-describedby={errors.nome ? 'patient-nome-error' : undefined}
              className={inputClassName}
              {...register('nome')}
            />
          </Field>

          <Field
            id="patient-data-nascimento"
            label="Data de nascimento"
            required
            error={errors.data_nascimento?.message}
          >
            <input
              id="patient-data-nascimento"
              type="date"
              required
              disabled={isBusy}
              aria-invalid={errors.data_nascimento ? true : undefined}
              aria-describedby={
                errors.data_nascimento ? 'patient-data-nascimento-error' : undefined
              }
              className={inputClassName}
              {...register('data_nascimento')}
            />
          </Field>

          <Field id="patient-email" label="E-mail" error={errors.email?.message}>
            <input
              id="patient-email"
              type="email"
              autoComplete="email"
              placeholder="nome@exemplo.com"
              disabled={isBusy}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'patient-email-error' : undefined}
              className={inputClassName}
              {...register('email')}
            />
          </Field>

          <Field id="patient-telefone" label="Telefone" error={errors.telefone?.message}>
            <input
              id="patient-telefone"
              type="tel"
              autoComplete="tel"
              placeholder="(00) 00000-0000"
              disabled={isBusy}
              aria-invalid={errors.telefone ? true : undefined}
              aria-describedby={errors.telefone ? 'patient-telefone-error' : undefined}
              className={inputClassName}
              {...register('telefone')}
            />
          </Field>

          <Field
            id="patient-contato-emergencia"
            label="Contato de emergência"
            error={errors.contato_emergencia?.message}
          >
            <input
              id="patient-contato-emergencia"
              type="text"
              placeholder="Nome e telefone"
              disabled={isBusy}
              aria-invalid={errors.contato_emergencia ? true : undefined}
              aria-describedby={
                errors.contato_emergencia ? 'patient-contato-emergencia-error' : undefined
              }
              className={inputClassName}
              {...register('contato_emergencia')}
            />
          </Field>

          <Field
            id="patient-observacoes"
            label="Observações administrativas"
            error={errors.observacoes_administrativas?.message}
          >
            <textarea
              id="patient-observacoes"
              rows={4}
              placeholder="Informações administrativas relevantes"
              disabled={isBusy}
              aria-invalid={errors.observacoes_administrativas ? true : undefined}
              aria-describedby={
                errors.observacoes_administrativas
                  ? 'patient-observacoes-error'
                  : undefined
              }
              className={textareaClassName}
              {...register('observacoes_administrativas')}
            />
          </Field>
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
            disabled={isBusy}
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
    </>
  )
})

export function toPatientCreateInput(values: PatientFormValues): PatientCreateValues {
  return patientCreateSchema.parse({
    nome: values.nome,
    email: values.email === '' ? null : values.email,
    telefone: values.telefone === '' ? null : values.telefone,
    data_nascimento: values.data_nascimento,
    contato_emergencia: values.contato_emergencia === '' ? null : values.contato_emergencia,
    observacoes_administrativas:
      values.observacoes_administrativas === '' ? null : values.observacoes_administrativas,
  })
}
