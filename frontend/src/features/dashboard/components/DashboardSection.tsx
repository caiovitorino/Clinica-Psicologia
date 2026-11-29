import { useId, type ReactNode } from 'react'

interface DashboardSectionProps {
  title: string
  description?: string
  children: ReactNode
}

export function DashboardSection({
  title,
  description,
  children,
}: DashboardSectionProps) {
  const titleId = useId()
  const descriptionId = useId()

  return (
    <section
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className="space-y-5"
    >
      <header className="space-y-1">
        <h2 id={titleId} className="text-lg font-semibold text-ink-900 sm:text-xl">
          {title}
        </h2>
        {description && (
          <p id={descriptionId} className="text-sm leading-6 text-ink-500">
            {description}
          </p>
        )}
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
    </section>
  )
}
