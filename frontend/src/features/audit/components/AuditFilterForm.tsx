import { useId, useState, type FormEvent } from 'react'
import { auditFiltersSchema } from '../schemas/auditSchema'
import type { AuditFilters } from '../types/audit'

export interface AuditFilterFormProps {
  onApply: (filters: AuditFilters) => void
  onClear: () => void
}

interface FilterDraft {
  usuario_id: string
  acao: string
  entidade: string
  de: string
  ate: string
}

const TEXT_LIMIT = 60

const EMPTY_DRAFT: FilterDraft = {
  usuario_id: '',
  acao: '',
  entidade: '',
  de: '',
  ate: '',
}

const FILTER_FIELDS: Array<keyof FilterDraft> = [
  'usuario_id',
  'acao',
  'entidade',
  'de',
  'ate',
]

interface FilterError {
  message: string
  fields: Array<keyof FilterDraft>
}

type BuildResult =
  | { filters: AuditFilters; error: null }
  | { filters: null; error: FilterError }

export function buildFilters(draft: FilterDraft): BuildResult {
  const raw: Record<string, unknown> = {}

  const usuarioId = draft.usuario_id.trim()
  if (usuarioId !== '') raw.usuario_id = Number(usuarioId)

  const acao = draft.acao.trim()
  if (acao !== '') raw.acao = acao

  const entidade = draft.entidade.trim()
  if (entidade !== '') raw.entidade = entidade

  const de = draft.de.trim()
  if (de !== '') raw.de = de

  const ate = draft.ate.trim()
  if (ate !== '') raw.ate = ate

  const parsed = auditFiltersSchema.safeParse(raw)
  if (parsed.success) {
    return { filters: parsed.data, error: null }
  }

  const paths = parsed.error.issues.map((issue) => String(issue.path[0]))
  const fields = FILTER_FIELDS.filter((field) => paths.includes(field))

  let message = 'Revise os filtros informados.'
  if (fields.includes('usuario_id')) {
    message = 'Informe um ID de usuário válido (inteiro positivo).'
  } else if (fields.includes('acao') || fields.includes('entidade')) {
    message = `Ação e entidade devem ter no máximo ${TEXT_LIMIT} caracteres.`
  } else if (fields.includes('de') || fields.includes('ate')) {
    message = 'Informe uma data e hora válidas.'
  }

  return { filters: null, error: { message, fields } }
}

const labelClassName = 'mb-1.5 block text-xs font-semibold text-ink-700'
const inputClassName =
  'w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2'
const primaryButtonClassName =
  'inline-flex items-center justify-center rounded-xl bg-sage-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2'
const secondaryButtonClassName =
  'inline-flex items-center justify-center rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-700 transition-colors hover:bg-sage-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-400 focus-visible:ring-offset-2'

export function AuditFilterForm({ onApply, onClear }: AuditFilterFormProps) {
  const [draft, setDraft] = useState<FilterDraft>(EMPTY_DRAFT)
  const [error, setError] = useState<FilterError | null>(null)

  const usuarioIdFieldId = useId()
  const acaoFieldId = useId()
  const entidadeFieldId = useId()
  const deFieldId = useId()
  const ateFieldId = useId()
  const errorId = useId()

  function updateField(field: keyof FilterDraft, value: string) {
    setError(null)
    setDraft((current) => ({ ...current, [field]: value }))
  }

  function handleTextChange(field: 'acao' | 'entidade', value: string) {
    updateField(field, value.slice(0, TEXT_LIMIT))
  }

  function inputA11y(field: keyof FilterDraft) {
    const invalid = error !== null && error.fields.includes(field)
    return {
      'aria-invalid': invalid ? true : undefined,
      'aria-describedby': invalid ? errorId : undefined,
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const result = buildFilters(draft)
    if (result.filters === null) {
      setError(result.error)
      return
    }

    setError(null)
    onApply(result.filters)
  }

  function handleClear() {
    setDraft({ ...EMPTY_DRAFT })
    setError(null)
    onClear()
  }

  return (
    <form
      aria-label="Filtros de auditoria"
      noValidate
      onSubmit={handleSubmit}
      className="border-b border-line bg-sage-50/40 px-5 py-4 sm:px-6"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <div>
          <label htmlFor={usuarioIdFieldId} className={labelClassName}>
            Usuário ID
          </label>
          <input
            id={usuarioIdFieldId}
            type="number"
            min={1}
            step={1}
            value={draft.usuario_id}
            onChange={(event) => updateField('usuario_id', event.target.value)}
            className={inputClassName}
            {...inputA11y('usuario_id')}
          />
        </div>

        <div>
          <label htmlFor={acaoFieldId} className={labelClassName}>
            Ação
          </label>
          <input
            id={acaoFieldId}
            type="text"
            maxLength={TEXT_LIMIT}
            value={draft.acao}
            onChange={(event) => handleTextChange('acao', event.target.value)}
            className={inputClassName}
            {...inputA11y('acao')}
          />
        </div>

        <div>
          <label htmlFor={entidadeFieldId} className={labelClassName}>
            Entidade
          </label>
          <input
            id={entidadeFieldId}
            type="text"
            maxLength={TEXT_LIMIT}
            value={draft.entidade}
            onChange={(event) => handleTextChange('entidade', event.target.value)}
            className={inputClassName}
            {...inputA11y('entidade')}
          />
        </div>

        <div>
          <label htmlFor={deFieldId} className={labelClassName}>
            Data inicial
          </label>
          <input
            id={deFieldId}
            type="datetime-local"
            value={draft.de}
            onChange={(event) => updateField('de', event.target.value)}
            className={inputClassName}
            {...inputA11y('de')}
          />
        </div>

        <div>
          <label htmlFor={ateFieldId} className={labelClassName}>
            Data final
          </label>
          <input
            id={ateFieldId}
            type="datetime-local"
            value={draft.ate}
            onChange={(event) => updateField('ate', event.target.value)}
            className={inputClassName}
            {...inputA11y('ate')}
          />
        </div>
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-3 text-sm text-danger-600">
          {error.message}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className={primaryButtonClassName}>
          Filtrar
        </button>
        <button type="button" onClick={handleClear} className={secondaryButtonClassName}>
          Limpar filtros
        </button>
      </div>
    </form>
  )
}
