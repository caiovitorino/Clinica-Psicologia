import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'

interface DashboardMetricCardProps {
  title: string
  value: number
  description?: string
  icon?: LucideIcon
}

function formatMetricValue(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(value)
}

export function DashboardMetricCard({
  title,
  value,
  description,
  icon: Icon,
}: DashboardMetricCardProps) {
  const titleId = useId()

  return (
    <article
      aria-labelledby={titleId}
      className="rounded-card border border-line bg-surface p-5 shadow-soft"
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <h3 id={titleId} className="min-w-0 break-words text-sm font-medium text-ink-500">
          {title}
        </h3>
        {Icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sage-50 text-sage-700">
            <Icon aria-hidden="true" className="h-5 w-5" />
          </span>
        )}
      </div>

      <dl className="mt-4">
        <dt className="sr-only">{title}</dt>
        <dd className="break-words text-3xl font-semibold tabular-nums tracking-tight text-ink-900">
          {formatMetricValue(value)}
        </dd>
      </dl>

      {description && (
        <p className="mt-2 text-xs leading-5 text-ink-500">{description}</p>
      )}
    </article>
  )
}
