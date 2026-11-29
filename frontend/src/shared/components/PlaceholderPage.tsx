interface PlaceholderPageProps {
  title: string
  description: string
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <section className="rounded-card border border-line bg-surface p-6 shadow-soft sm:p-8">
      <h2 className="text-xl font-semibold text-ink-900">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-500">{description}</p>
    </section>
  )
}
